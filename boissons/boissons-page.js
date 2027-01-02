/* La page « Les boissons » : l'ardoise (tout ce qu'il y a à boire), les cocktails qu'on peut faire avec, et qui veut quoi.
   La liste, les commandes et leur partage entre appareils sont dans lib/boissons.js ; les recettes dans lib/cocktails.js.
   OÙ. Seule (sur une tablette, un PC, le téléphone de l'hôte), ou dans un cadre : la télécommande (?integre=1, &vue=commande) et les écrans de la soirée.
   Seule et sans écran de la soirée en route, elle répond elle-même aux téléphones des invités (relie, plus bas). */
(()=>{
const B=window.BOISSONS,K=window.COCKTAILS,A=window.ARDOISE,P=new URLSearchParams(location.search),$=i=>document.getElementById(i),INTEGRE=P.has('integre'),
  ECRAN_SOIREE=(()=>{try{return!!(window.CHEZ&&CHEZ.ENSEMBLE)}catch(e){return false}})(),RACINE=new URL('../',location.href).href;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},bt=(x,f,c='bt')=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b},s=(n,m)=>n+' '+m+(n>1?'s':'');
document.body.classList.toggle('integre',INTEGRE);
/* sur un écran de la soirée, la barre de ensemble/ paraît au milieu en haut : nos boutons se font plus courts, à droite */
if(ECRAN_SOIREE){document.body.classList.add('chez');$('bAjout').textContent='Ajouter';$('bCom').textContent='Commander'}
let vue='l',touche=0,serre=false,poche=false,montres=null;const vuC=new Set(B.commandes().map(c=>c.id));

/* ---------- la place : large (tout ensemble), debout (l'un sous l'autre), serré (une chose à la fois) ---------- */
function place(){const w=innerWidth,h=innerHeight;serre=w<760||h<430;document.body.classList.toggle('serre',serre);document.body.classList.toggle('debout',!serre&&h>w*1.05);document.body.classList.toggle('regarde',ECRAN_SOIREE&&serre);poche=serre&&!ECRAN_SOIREE;document.body.classList.toggle('poche',poche);ajuste();cadre()}
/* les plus grandes lettres possibles, tant que toute la liste tient : on essaie d'une à six colonnes */
function ajuste(){const c=$('cols');c.classList.remove('defile');c.style.columnCount='';if(poche)return;const lg=B.aBoire().length>30;if(lg!==document.body.classList.contains('longue')){document.body.classList.toggle('longue',lg);cadre()}const W=c.clientWidth;if(!W||!c.children.length)return;
  const S=[...c.querySelectorAll('.rub button')],u=parseFloat(getComputedStyle(document.body).fontSize),bas=Math.max(17,u*.8),tient=t=>{c.style.setProperty('--t',t+'px');return !S.some(x=>x.scrollWidth>x.clientWidth+1)&&c.scrollWidth<=c.clientWidth+t*.4&&/* les boutons débordent un peu de leur colonne */c.scrollHeight<=c.clientHeight+2};let mieux=0,nb=1;
  for(let k=1;k<7;k++){let a=bas,b=Math.min(u*2.4,W/k/8.35);const mini=Math.max(a,mieux*1.05);if(b<=mini)break;c.style.columnCount=k;if(tient(b))a=b;else{if(!tient(mini))continue;a=mini;for(let i=0;i<6;i++){const m=(a+b)/2;if(tient(m))a=m;else b=m}}if(a>mieux){mieux=a;nb=k}}
  if(!mieux){c.style.columnCount='';c.style.setProperty('--n',Math.max(1,Math.floor(W/bas/7.5)));c.style.setProperty('--t',Math.max(19,bas)+'px');c.classList.add('defile');return}c.style.columnCount=nb;tient(mieux)}
/* les cartes : toutes à la fois si elles restent assez grandes, sinon des pages entières */
let pas=0;
function cadre(){const c=$('cartes'),n=c.querySelectorAll('.carte').length;if(!n||serre){c.style.cssText='';$('cock').classList.remove('pages');pas=0;pages();return}
  const u=parseFloat(getComputedStyle(document.body).fontSize),g=u*.7,W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;const cmax=Math.max(2,Math.floor((W+g)/(u*8.2+g)));let C=0,h=0;
  for(let k=Math.min(2,n);k<=cmax;k++){const w=(W-(k-1)*g)/k,l=Math.ceil(n/k),y=Math.min((H-(l-1)*g)/l,w*1.12);if(y>=Math.max(w*.86,190)){C=k;h=y;break}}
  if(!C){C=cmax;const w=(W-(C-1)*g)/C,l=Math.max(1,Math.round((H+g)/(Math.max(w*1.12,205)+g)));h=(H-(l-1)*g)/l;pas=l*(h+g)}else pas=0;
  c.style.setProperty('--c',C);c.style.setProperty('--h',h+'px');c.style.setProperty('--k',Math.min(1.5,Math.max(.82,Math.min((W-(C-1)*g)/C/(u*12.4),h/(u*12)))));const i=c.querySelector('.im'),q=i.clientWidth/Math.max(1,i.clientHeight);c.style.setProperty('--b',q>1.12?'auto '+Math.min(q*100,122)+'%':'cover');pages()}
function pages(){for(const b of document.querySelectorAll('.pg'))b.hidden=!pas}
function tourne(d){const c=$('cartes'),fin=c.scrollHeight-c.clientHeight;if(fin<4)return;const y=c.scrollTop;c.scrollTo({top:d>0?(y>=fin-4?0:Math.min(fin,(Math.round(y/pas)+1)*pas)):(y<=4?fin:Math.max(0,(Math.ceil(y/pas-.05)-1)*pas)),behavior:'smooth'})}
setInterval(()=>{if(pas&&!$('feuille').open&&Date.now()-touche>40e3&&document.visibilityState==='visible')tourne(1)},14e3);
/* un petit cadre d'écran montre chaque chose à son tour */
setInterval(()=>{if(!document.body.classList.contains('regarde'))return;const V=['l',...(K.faisables(B.noms()).length?['c']:[]),...(B.commandes().length?['q']:[])];vue=V[(V.indexOf(vue)+1)%V.length];peint(true)},11e3);
for(const e of['pointerdown','wheel','keydown'])addEventListener(e,()=>{touche=Date.now()},{passive:true});

/* ---------- l'ardoise ---------- */
const lisible=A.lisible;
/* avec et sans alcool mêlés, à proportion : la première page montre des deux */
const possibles=()=>{const F=K.faisables(B.noms()),S=F.filter(f=>f.r.s),A=F.filter(f=>!f.r.s),place=L=>L.map((f,i)=>[(i+.5)/L.length,f]);return[...place(S),...place(A)].sort((a,b)=>a[0]-b[0]).map(x=>x[1])};
let sig={};const change=(q,v)=>{v=JSON.stringify(v);if(sig[q]===v)return false;sig[q]=v;return true};
/* sur un téléphone, la liste et les cocktails se rangent en pages qu'on tourne du doigt (lib/ardoise.js) */
const rubs=L=>K.ORDRE.map(g=>({k:g,nom:K.GROUPES[g],court:A.COURT[g],c:A.COUL[g],L:L.filter(x=>x.g===g).map(x=>({id:x.id,n:x.n,fini:x.e}))})).filter(f=>f.L.length);
const pL=el('div','pocheL'),pC=el('div','pocheC'),pV=el('div','pocheV');$('liste').append(pL);$('cock').append(pC,pV);
function pochette(L,F){$('cols').classList.toggle('seul',!L.length);if(!poche)return;pL.hidden=!L.length;A.carte(pL,{genre:'mots',F:rubs(L),choisi:()=>false,touche:boisson,milieu:()=>bt('Ajouter une boisson',ajout,'')});pC.hidden=!F.length;A.carte(pC,{genre:'verres',F:K.familles(F),choisi:()=>false,touche:(k,r)=>cocktail(r),milieu:F.length>1?()=>bt('Surprends-moi',surprise,''):null});
  const Q=F.length<5&&L.length?K.presque(B.noms(),4):[];if(!change('v',[F.length>0,L.length>0,Q.map(q=>q.c)]))return;pV.hidden=!!F.length&&!Q.length;pV.replaceChildren();
  if(!F.length)pV.append(el('p','vide',L.length?'Avec cette liste, aucun mélange connu pour l’instant.':'Ils s’affichent ici tout seuls, dès que la liste contient de quoi les faire.'));
  if(Q.length){const m=el('div','manque');m.append(el('p','','Une seule chose de plus et c’est possible :'),...Q.map(q=>plus(q)));pV.append(m)}}
function peint(force){const L=B.aBoire(),F=possibles(),C=B.commandes(),N=Date.now();
  if(change('l',[L.map(x=>[x.id,x.n,x.g,x.e])])){const neufs=montres?L.filter(x=>!montres.has(x.id)).map(x=>x.id):[];montres=new Set(L.map(x=>x.id));const c=$('cols');
    c.replaceChildren(...K.ORDRE.flatMap(g=>{const D=L.filter(x=>x.g===g);if(!D.length)return[];const r=el('div','rub');r.style.setProperty('--c',A.COUL[g]);r.append(el('h2','',K.GROUPES[g]),...D.map(x=>{const b=bt(x.n,()=>boisson(x.id),(x.e?'fini ':'')+(neufs.includes(x.id)?'neuf ':'')+(/\S{17}/.test(x.n)?'coupe':''));if(x.e)b.setAttribute('aria-label',x.n+', il n’y en a plus');return b}));return[r]}));
    if(!L.length)c.append(el('p','vide','Rien d’écrit pour l’instant. Touche « Ajouter une boisson ».'));ajuste()}
  if(change('c',[F.map(f=>f.r.k),L.length>0])||force){const c=$('cartes'),y=c.scrollTop;$('cockT').textContent=F.length?s(F.length,'cocktail'):'Les cocktails';$('cockT').append(...['‹','›'].map((x,i)=>{const b=bt(x,()=>tourne(i?1:-1),'pg');b.setAttribute('aria-label',i?'Cocktails suivants':'Cocktails précédents');return b}),...(F.length>1?[bt('Surprends-moi',surprise,'sur')]:[]));
    const Q=F.length<5&&L.length?K.presque(B.noms(),6):[];
    c.replaceChildren(...F.map(({r})=>{const f=K.teinte(r),b=bt('',()=>cocktail(r),'carte'),i=el('span','im'),t=el('span','tx'),d=el('small','',K.avec(r));b.style.setProperty('--f',f);b.style.setProperty('--x',lisible(f));i.style.backgroundImage='url('+RACINE+K.photo(r)+')';if(r.s)d.prepend(el('i','','Sans alcool. '));t.append(el('b','',r.n),d);b.append(i,t);return b}));
    if(!F.length)c.append(el('p','vide',L.length?'Avec cette liste, aucun mélange connu pour l’instant.':'Ils s’affichent ici tout seuls, dès que la liste contient de quoi les faire.'));
    if(Q.length){const m=el('div','manque');m.append(el('p','','Une seule chose de plus et c’est possible :'),...Q.map(q=>plus(q)));c.append(m)}cadre();if(!force)c.scrollTop=y}
  if(change('q',C.map(c=>[c.id,c.p,c.b,Math.floor((N-c.t)/6e4)]))){const avant=$('com').hidden;$('com').hidden=!C.length&&!serre;$('tickets').replaceChildren(...C.map(c=>{const d=el('div','ticket'+(vuC.has(c.id)?'':' neuf')),x=el('div'),m=Math.floor((N-c.t)/6e4),p=el('span','','pour '+c.p),r=K.R.find(r=>r.n===c.b);p.append(el('small','',m<1?', à l’instant':', '+m+' min'));x.append(el('b','',c.b||'Verre vide'),p);if(r){x.style.cursor='pointer';x.onclick=()=>cocktail(r)}
        d.append(x,bt('Servi',()=>{B.sert(c.id);dit((c.b||'Un verre')+' pour '+c.p+' : servi.','Annuler',()=>B.attend(c.id))},''));return d}));
    if(!C.length)$('tickets').append(el('p','vide','Personne n’attend de verre.'));for(const c of C)vuC.add(c.id);if(avant!==$('com').hidden&&!serre)place()}
  const V=[['l','À\u00a0boire'],['c','Cocktails',F.length],['q','Commandes',C.length]];
  if(change('o',[V,vue,serre]))$('onglets').replaceChildren(...V.map(([v,n,k])=>{const b=bt(n,()=>{vue=v;peint()},'');if(k)b.append(el('small','',k));b.setAttribute('aria-pressed',String(v===vue));return b}));
  if(document.body.dataset.vue!==vue){document.body.dataset.vue=vue;if(serre){ajuste();cadre()}}$('com').hidden=!C.length&&!serre;$('bCom').hidden=!L.length;pochette(L,F);if(dedans)dedans()}
const plus=(q,apres)=>{const b=bt('+ '+q.n,()=>{B.ajoute(q.n);dit(q.n+' est dans la liste.');if(apres)apres()});b.title=q.L.map(r=>r.n).join(', ');return b};

/* ---------- la feuille ---------- */
let dedans=null;const F=$('feuille');
function ouvre(titre,corps,pied,large){dedans=null;F.classList.toggle('large',!!large);const t=el('div','tete'),x=bt('✕',ferme,'bt rond'),c=el('div','corps');x.setAttribute('aria-label','Fermer');t.append(el('h2','',titre),x);c.append(...corps);const T=[t,c];if(pied&&pied.length){const p=el('div','pied');p.append(...pied);T.push(p)}$('contenu').replaceChildren(...T);F.setAttribute('aria-label',titre);if(!F.open)F.showModal();F.focus();return c}
function ferme(){if(F.open)F.close()}
F.addEventListener('close',()=>{dedans=null;$('contenu').replaceChildren()});F.addEventListener('click',e=>{if(e.target===F)ferme()});
let tMot=0;function dit(t,nom,f){const m=$('mot');m.replaceChildren(el('span','',t));if(f)m.append(bt(nom,()=>{f();m.classList.remove('la')},''));if(F.open)F.append(m);else document.body.append(m);requestAnimationFrame(()=>m.classList.add('la'));clearTimeout(tMot);tMot=setTimeout(()=>m.classList.remove('la'),f?7000:3000)}
F.addEventListener('close',()=>document.body.append($('mot')));

/* pour qui ? les prénoms déjà servis ce soir, et un champ pour les autres */
function pourQui(valide){const d=el('div','grp'),f=el('form','champ'),i=el('input'),N=B.prenoms();i.placeholder=N.length?'Un autre prénom':'Le prénom';i.setAttribute('aria-label','Prénom');i.maxLength=14;i.autocomplete='off';i.enterKeyHint='done';const go=el('button','bt vif','Commander');go.type='submit';f.append(i,go);f.onsubmit=e=>{e.preventDefault();const n=B.propre(i.value,14);if(n)valide(n);else i.focus()};
  if(N.length){const p=el('div','puces');p.append(...N.map(n=>bt(n,()=>valide(n),'')));d.append(p)}d.append(f);return d}
const passe=(b,n)=>{B.commande({p:n[0].toUpperCase()+n.slice(1),b});if(serre)vue='q';ferme();peint();dit('C’est noté : '+b+' pour '+n+'.')};

function boisson(id){const x=B.liste().find(x=>x.id===id);if(!x)return;const C=[];
  if(!x.e)C.push(el('h3','','C’est pour qui ?'),pourQui(n=>passe(x.n,n)),el('div','filet'));
  const ou=possibles().filter(({r})=>K.lit(x.n).c.some(c=>r.i.some(i=>i[2]===c)));if(ou.length&&!x.e){const p=el('div','puces');p.append(...ou.map(({r})=>bt(r.n,()=>cocktail(r),'')));C.push(el('h3','','Dans quels cocktails ?'),p,el('div','filet'))}
  const r=el('div','rang');r.append(bt(x.e?'Il y en a de nouveau':'Il n’y en a plus',()=>{B.change(id,{e:!x.e});ferme();dit(x.e?x.n+' : il y en a de nouveau.':x.n+' : il n’y en a plus.','Annuler',()=>B.change(id,{e:x.e}))}),bt('Corriger',()=>corrige(id)),bt('Retirer de la liste',()=>{B.retire(id);ferme();dit(x.n+' n’est plus dans la liste.','Annuler',()=>B.remet(id))}));C.push(r);ouvre(x.n,C)}
function corrige(id){const x=B.liste().find(x=>x.id===id);if(!x)return;const f=el('form','corps'),i=el('input'),g=el('select');f.style.padding='0';i.value=x.n;i.maxLength=40;i.setAttribute('aria-label','Nom');g.setAttribute('aria-label','Rubrique');for(const k of K.ORDRE){const o=el('option','',K.GROUPES[k]);o.value=k;o.selected=k===x.g;g.append(o)}
  const v=el('button','bt vif','Enregistrer');v.type='submit';f.append(el('h3','','Le nom'),i,el('h3','','La rubrique'),g,v);let mien=false;g.onchange=()=>{mien=true};i.oninput=()=>{if(!mien){const c=K.lit(i.value).g;if(c!=='x')g.value=c}};f.onsubmit=e=>{e.preventDefault();B.change(id,{n:i.value,g:g.value});ferme()};ouvre('Corriger',[f]);i.focus()}
/* on ne sait pas quoi prendre : les verres défilent et s'arrêtent sur un cocktail qu'on peut faire */
function surprise(){const L=possibles().map(({r})=>({n:r.n,avec:K.avec(r),s:r.s,u:K.photo(r,true),g:K.photo(r),c:K.teinte(r),r}));if(L.length)ouvre('Surprends-moi',[A.rouleau({L,bouton:'Voir la recette',prend:x=>cocktail(x.r)})])}
function cocktail(r){const qui=()=>{const q=el('div','grp qui');q.append(el('h3','','C’est pour qui ?'),pourQui(n=>passe(r.n,n)));return q},f=K.recette(r,B.noms()),d=el('div','recette'),im=el('div','im'),t=el('div','grp'),ul=el('ul'),ol=el('ol');im.style.backgroundImage='url('+RACINE+K.photo(r)+')';
  ul.append(...f.i.map(x=>{const li=el('li');if(x[0])li.append(el('b','',x[0]+' '));li.append((x[0]?x[1]:x[1][0].toUpperCase()+x[1].slice(1))+(x[3]&&(!x[2]||['sucre','sel','glacons'].includes(x[2]))?' (si tu en as)':''));return li}));ol.append(...f.p.map(p=>el('li','',p)));
  t.append(el('p','',f.d),el('h3','','Pour '+(/^(Tasse|Flûte|Coupe)/.test(r.v)?'une ':'un ')+r.v[0].toLowerCase()+r.v.slice(1)),ul,el('h3','','La recette'),ol);if(r.s)t.prepend(el('p','ok','Sans alcool'));d.append(im,t);
  ouvre(r.n,[d,...(poche?[]:[el('div','filet'),qui()]),...(r.s?[]:[el('p','petit','L’abus d’alcool est dangereux pour la santé, à consommer avec modération.')])],poche?[qui()]:null,1)}

/* noter une commande : la boisson, puis le prénom */
function note(){let b='';const pied=el('div','grp'),c=ouvre('Noter une commande',[],[pied],1);pied.style.flex='1';const M=el('div','choix');
  const dessine=()=>{const L=B.aBoire().filter(x=>!x.e),D=possibles(),bouton=n=>{const x=bt(n,()=>{b=b===n?'':n;dessine()},'');x.setAttribute('aria-pressed',String(b===n));return x},p=el('div','puces'),q=el('div','puces');p.append(...L.map(x=>bouton(x.n)));q.append(...D.map(({r})=>bouton(r.n)));
    if(poche&&L.length){if(!M.isConnected)c.replaceChildren(M);A.carte(M,{genre:'mots',F:[...rubs(L),...(D.length?[{k:'k',nom:'Cocktails',c:'#ffd66b',L:D.map(({r})=>({n:r.n}))}]:[])].map(f=>({...f,L:f.L.map(x=>({...x,id:x.n}))})),choisi:n=>n===b,touche:n=>{b=b===n?'':n;dessine()}})}
    else{const y=c.scrollTop;c.replaceChildren(...(L.length?[p]:[el('p','','La liste est vide : ajoute d’abord ce qu’il y a à boire.'),bt('Ajouter une boisson',ajout,'bt vif')]),...(D.length?[el('h3','','Les cocktails'),q]:[]));c.scrollTop=y}pied.parentNode.hidden=!L.length;pied.replaceChildren(...(b?[el('h3','',b+', c’est pour qui ?'),pourQui(n=>passe(b,n))]:[el('p','','Touche ce qu’on te demande, puis dis pour qui.')]))};dessine()}

/* ajouter : ce qu'on tape, ce qu'on touche, et la bouteille qui ouvrirait des cocktails */
const IDEES={s:['Eau','Eau gazeuse','Coca','Orangina','Limonade','Thé glacé','Tonic','Ginger beer','Jus d’orange','Jus de pomme','Jus d’ananas','Jus de pamplemousse','Jus de cranberry','Jus de tomate','Jus multifruit','Champomy','Bière sans alcool','Lait','Sirop de grenadine','Sirop de menthe','Sirop d’orgeat'],b:['Bière blonde','Bière brune','Bière blanche','Cidre'],v:['Champagne','Crémant','Prosecco','Vin blanc','Vin rouge','Vin rosé'],
  a:['Rhum','Vodka','Gin','Whisky','Tequila','Cachaça','Cognac','Pastis','Porto','Martini rouge','Martini blanc','Aperol','Campari','Crème de cassis','Crème de pêche','Triple sec','Curaçao bleu','Get 27','Baileys','Malibu','Amaretto','Limoncello','Liqueur de café','Liqueur de sureau','Punch'],c:['Café','Thé','Tisane','Chocolat chaud','Vin chaud'],
  m:['Citrons verts','Citrons','Menthe fraîche','Oranges','Concombre','Lait de coco','Cannelle','Miel']};
/* le frais ne se commande pas : il n'est pas sur l'ardoise, on dit seulement ici qu'on en a. Ce qu'on a tapé d'autre dans ce genre y paraît aussi */
const idees=()=>[...K.ORDRE,'m'].filter(g=>IDEES[g]).map(g=>({k:g,nom:g==='m'?'En cuisine':K.GROUPES[g],court:A.COURT[g],c:A.COUL[g],L:[...IDEES[g],...(g==='m'?B.liste().filter(x=>x.g==='m'&&!IDEES.m.some(m=>B.plat(m)===B.plat(x.n))).map(x=>x.n):[])].map(n=>({id:n,n}))}));
function ajout(){const f=el('form','champ'),i=el('input'),go=el('button','bt vif','Ajouter'),res=el('p','ok'),Q=el('div','grp'),I=el('div','grp'),bilan=el('p');if(!poche)I.style.gap='1em';go.type='submit';i.placeholder=poche?'Rhum, coca, IPA…':'Rhum, jus de mangue, IPA de Théo…';i.setAttribute('aria-label','Boissons à ajouter, séparées par des virgules');i.autocomplete='off';i.enterKeyHint='done';i.maxLength=400;f.append(i,go);res.setAttribute('role','status');res.hidden=true;
  f.onsubmit=e=>{e.preventDefault();const R=B.ajoute(i.value);if(!R.length){i.focus();return}const N=B.liste().filter(x=>R.includes(x.id)).map(x=>x.n);res.hidden=false;res.textContent=N.length<4?'Dans la liste : '+N.join(', ')+'.':N.length+' boissons de plus dans la liste.';i.value='';i.focus()};
  ouvre(poche?'Ajouter une boisson':'Qu’est-ce qu’il y a à boire ?',[f,res,Q,...(poche?[]:[el('h3','','Ou touche ce que tu as :')]),I],poche?null:[bilan,bt('C’est fini',ferme,'bt vif')],1);if(poche){bilan.className='petit';f.after(bilan)}let sg='';
  dedans=()=>{const L=B.aBoire(),n=B.noms(),D=K.faisables(n).length,x=JSON.stringify([B.liste().map(x=>[x.id,x.n,x.e]),D]);if(x===sg)return;sg=x;bilan.textContent=L.length?s(L.length,'boisson')+' dans la liste, '+(D?s(D,'cocktail')+(D>1?' possibles.':' possible.'):'pas encore de cocktail.'):'La liste est vide.';
    const P=L.length?K.presque(n,poche?1:4):[];Q.replaceChildren();if(P.length){const p=el('div','puces');p.append(...P.map(q=>{const b=bt('+ '+q.n,()=>B.ajoute(q.n),'');b.append(el('small','',(poche?' : ':'')+(q.L.length>3||poche?s(q.L.length,'cocktail')+' de plus':q.L.map(r=>r.n).join(', '))));return b}));Q.append(...(poche?[]:[el('h3','','Avec une seule chose de plus :')]),p)}
    const bascule=m=>{const y=B.a(m);if(y)B.retire(y.id);else B.ajoute(m)};I.classList.toggle('choix',poche);if(poche)return A.carte(I,{genre:'mots',coche:true,F:idees(),choisi:m=>!!B.a(m),touche:bascule,milieu:()=>bt('C’est fini',ferme,'')});
    I.replaceChildren(...idees().map(f=>{const d=el('div','grp'),p=el('div','puces');p.append(...f.L.map(({n})=>{const b=bt(n,()=>bascule(n),'');b.setAttribute('aria-pressed',String(!!B.a(n)));return b}));d.append(el('h3','',f.nom+(f.k==='m'?', pour les cocktails':'')),p);return d}))};dedans();if(matchMedia('(hover:hover)').matches)i.focus()}

function menu(){const C=[],l=!window.CHEZ&&window.APPLIS&&APPLIS.cle&&window.REGIE;if(l&&P.get('qr')!=='0'){const q=el('div');q.id='qr';C.push(el('p','','Les invités scannent ce code une fois : « J’ai soif ! » leur montre la liste et les cocktails, et leur commande arrive ici.'),q);REGIE.qr(q,APPLIS.lienSoiree(R?R.relais:0))}
  const r=el('div','rang');if(!INTEGRE&&!ECRAN_SOIREE){if(document.documentElement.requestFullscreen)r.append(bt(document.fullscreenElement?'Quitter le plein écran':'Plein écran',()=>{ferme();if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})}))}
  if(B.liste().length)r.append(bt('Tout effacer',()=>{const L=B.liste(),Q=B.commandes().map(c=>c.id);ouvre('Tout effacer ?',[el('p','','La liste ('+s(B.aBoire().length,'boisson')+') et les commandes en attente seront vidées sur tous les écrans.'),(()=>{const d=el('div','rang');d.append(bt('Tout effacer',()=>{B.vide();ferme();dit('L’ardoise est effacée.','Annuler',()=>{for(const x of L){B.remet(x.id);if(x.e)B.change(x.id,{e:1})}for(const q of Q)B.attend(q)})},'bt vif'),bt('Garder la liste',ferme));return d})()])}));
  if(!INTEGRE&&!ECRAN_SOIREE)r.append(bt('Retour à GeoBoum perso',()=>{location.href='../menu.html'}));C.push(r);ouvre('Réglages',C)}
$('bAjout').onclick=ajout;$('bCom').onclick=note;$('bMenu').onclick=menu;

/* ---------- seule sur son appareil : la liaison avec la soirée ---------- */
let R=null,ailleurs=0,son=null;const MOI=Math.random().toString(36).slice(2,10),vus=new Map();
const seul=()=>Date.now()-ailleurs>9000;
function sonnette(){try{son=son||new(window.AudioContext||window.webkitAudioContext)();if(son.state==='suspended')son.resume();if(son.state!=='running')return;const t0=son.currentTime+.02;for(const[dt,v]of[[0,1],[.22,.8]])for(const[f,a,d]of[[2093,.2,1.1],[4186,.07,.5],[1046.5,.07,.8]]){const o=son.createOscillator(),g=son.createGain(),t=t0+dt;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*v,t+.004);g.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(g);g.connect(son.destination);o.start(t);o.stop(t+d+.05)}}catch(e){}}
addEventListener('pointerdown',()=>{if(!window.CHEZ&&!son)try{son=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}},{once:true});
async function relie(){if(window.CHEZ||!window.REGIE||!window.APPLIS||!APPLIS.regie||!window.mqtt)return;const S='jeuxausol-soiree-v1/'+APPLIS.soiree,C=await APPLIS.coffre('soif');if(!C)return;const T0=Date.now();
  async function appel(t,m){if(typeof m.x!=='string'||m.x.length>600)return;const o=await C.lit(m.x);if(!o||typeof o.id!=='string'||t!==S+'/s/'+o.id||!(o.k>0))return;const vu=async()=>{if(seul())R.dit(S+'/a/soif',{j:'soif/',de:MOI,x:await C.ecrit({vu:o.id,k:o.k})})},a=vus.get(o.id);
    if(a&&o.k<=a){if(o.k===a)vu();return}if(vus.size>80&&!a)return;vus.set(o.id,o.k);const n=B.propre(o.n,12);let b=B.appel(o,n);if(!b){B.commande({p:n,b:'',i:o.id,k:o.k});b={b:'x'}}if(b.b&&seul())sonnette();vu()}
  R=await REGIE.canal({code:APPLIS.soiree,k:APPLIS.cle,g:APPLIS.regie,sujets:['a/boissons','a/soif','e','s/+','f/+'].map(x=>S+'/'+x),surAutre(t,m){
    if(t===S+'/a/boissons')return B.recoit(m);if(t===S+'/a/soif'||t===S+'/e'){if(!m.de)ailleurs=Date.now();return}
    if(t.startsWith(S+'/s/'))return appel(t,m);if(t.startsWith(S+'/f/')&&m.bo===1)B.demande()}});
  if(!R)return;B.relie({dit:o=>R.dit(S+'/a/boissons',o)});
  /* aucun écran de la soirée en route : c'est cette page qui dit aux téléphones qu'on les écoute */
  setInterval(()=>{if(!seul()||Date.now()-T0<5000)return;R.dit(S+'/a/soif',{j:'soif/',de:MOI});R.dit(S+'/e',{j:'salon/',c:'',a:'',s:1,mur:0,de:MOI})},3000)}
let veille=null;const eveil=async()=>{if(INTEGRE||window.CHEZ||!navigator.wakeLock||document.visibilityState!=='visible')return;try{veille=await navigator.wakeLock.request('screen')}catch(e){}};document.addEventListener('visibilitychange',eveil);

/* ---------- départ ---------- */
window.SURPRISE={occupe:()=>F.open||Date.now()-touche<60e3,get dernier(){return touche}};
const arret=B.surChange(()=>peint());addEventListener('pagehide',()=>{arret()});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
let tT=0;addEventListener('resize',()=>{clearTimeout(tT);tT=setTimeout(()=>{place();peint(true)},120)});
document.body.dataset.vue=vue;place();peint();setInterval(()=>peint(),15e3);eveil();relie();
if(document.fonts)document.fonts.ready.then(()=>{ajuste();cadre()});
if(P.get('vue')==='commande')note();else if(!B.liste().length&&!ECRAN_SOIREE)ajout();
window.__boissons={get lie(){return!!(R&&R.lie)},get seul(){return seul()},possibles,IDEES};
})();
