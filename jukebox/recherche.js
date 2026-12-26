/* La recherche de chansons, la même sur le téléphone des invités et sur l'écran du juke-box. Elle se conduit comme celle de Spotify : on tape, tout
   apparaît (meilleur résultat, titres, artistes, albums), un « + » ajoute, un artiste ou un album s'ouvre, la flèche ramène d'où l'on vient.
   Elle ne parle jamais à Spotify : c'est l'écran aux commandes qui cherche (moteur.js) et qui répond.
     RECHERCHE(boite, {demande(m), etat(x), agit(x, etat), idees, vus, histoire, ERR})
   demande : promesse de réponse à {t:'cherche'|'artiste'|'album', …} ; etat : '' à ajouter, 'mien' ajoutée par moi, 'autre' proposée par un autre (un cœur),
   'la' déjà là, 'passee' ; agit : ce que fait le bouton ; vus : clé localStorage des dernières choses ouvertes ; histoire : la touche retour du
   téléphone revient d'une page en arrière, puis ferme. Rend {ouvre, ferme, maj, resus}. */
const RECHERCHE=(boite,o)=>{
const el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;if(t==='button')e.type='button';return e},duree=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const D={retour:'M20 11H7.800l5.600-5.600L12 4l-8 8 8 8 1.400-1.400L7.800 13H20z',loupe:'M10.500 3a7.500 7.500 0 1 0 4.600 13.400l4.500 4.500 1.400-1.400-4.500-4.500A7.500 7.500 0 0 0 10.500 3zm0 2a5.500 5.500 0 1 1 0 11 5.500 5.500 0 0 1 0-11z',croix:'M6.400 5L5 6.400 10.600 12 5 17.600 6.400 19 12 13.400 17.600 19 19 17.600 13.400 12 19 6.400 17.600 5 12 10.600z',
  plus:'M10.700 4h2.600v6.700H20v2.600h-6.700V20h-2.600v-6.700H4v-2.600h6.700z',coche:'M9.500 18.600L3.400 12.500l1.900-1.900 4.200 4.200 9.200-9.200 1.900 1.900z',coeur:'M12 21S3 14.500 3 8.500C3 5.500 5.300 3.500 7.800 3.500c1.700 0 3.300 1 4.200 2.600.9-1.600 2.500-2.600 4.200-2.600C18.700 3.500 21 5.500 21 8.500 21 14.500 12 21 12 21z',suite:'M9 4.500L7.500 6l6 6-6 6L9 19.500l7.500-7.500z'};
const svg=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');p.setAttribute('d',D[d]);s.append(p);return s};
const image=(h,cl)=>{const i=el('img',cl);i.alt='';i.loading='lazy';i.decoding='async';if(h)i.src='https://i.scdn.co/image/'+String(h).replace(/^ab67616d0000(4851|b273)/,'ab67616d00001e02');i.onerror=()=>i.removeAttribute('src');return i};
const rond=(d,nom,f,cl='')=>{const b=el('button','r-rond '+cl);b.append(svg(d));b.setAttribute('aria-label',nom);b.onclick=f;return b};

/* ---------- la barre ---------- */
const barre=el('form','r-barre'),label=el('label','r-champ'),champ=el('input'),filtres=el('div','r-filtres'),corps=el('div','r-corps');boite.classList.add('r');barre.setAttribute('role','search');
Object.assign(champ,{type:'search',id:'q',maxLength:120,autocomplete:'off',placeholder:'Que veux-tu écouter ?',enterKeyHint:'search',spellcheck:false});champ.setAttribute('autocorrect','off');champ.setAttribute('aria-label','Titre, artiste ou album');corps.id='resultats';
const retour=rond('retour','Retour',()=>recule(),'r-retour'),efface=rond('croix','Effacer',()=>{champ.value='';tape();champ.focus()},'r-efface');label.append(svg('loupe'),champ,efface);barre.append(retour,label);if(o.fin)barre.append(o.fin);
filtres.setAttribute('role','group');filtres.setAttribute('aria-label','Montrer');const FILTRES=[['','Tout'],['t','Titres'],['a','Artistes'],['l','Albums']].map(([y,n])=>{const b=el('button','',n);b.onclick=()=>{filtre=y;corps.scrollTop=0;peint()};filtres.append(b);return[y,b]});
boite.append(barre,filtres,corps);

/* ---------- les pages : la recherche, et par-dessus les artistes et les albums ouverts ---------- */
const pile=[];let q='',R=null,filtre='',n=0,t=0,yQ=0,ouverte=!o.histoire;
const haut=()=>pile[pile.length-1];
function pousse(v){champ.blur();if(haut())haut().y=corps.scrollTop;else yQ=corps.scrollTop;pile.push(v);if(o.histoire)history.pushState({r:pile.length+1},'');peint();corps.scrollTop=0;charge(v)}
function depile(m){while(pile.length>m)pile.pop();peint();corps.scrollTop=haut()?haut().y||0:yQ}
function recule(){if(o.histoire)history.back();else if(pile.length)depile(pile.length-1)}
if(o.histoire)addEventListener('popstate',e=>{const m=e.state&&e.state.r||0;if(!ouverte){if(m)history.back();return}if(!m)return cache();if(m-1<pile.length)depile(m-1)});
function cache(){ouverte=false;champ.blur();boite.hidden=true;document.documentElement.classList.remove('r-ouverte');pile.length=0}
function ouvre(){if(!ouverte){ouverte=true;if(o.histoire)history.pushState({r:1},'');document.documentElement.classList.add('r-ouverte')}boite.hidden=false;peint();champ.focus({preventScroll:true})}
/* tout refermer d'un coup : autant de pas en arrière que de pages ouvertes */
function ferme(){if(!ouverte)return;if(o.histoire){const m=pile.length+1;cache();history.go(-m)}else{pile.length=0;peint()}}
function vide(){champ.value='';q='';R=null;filtre='';n++;pile.length=0;yQ=0;peint();corps.scrollTop=0}

/* ---------- demander ---------- */
/* trop de monde à la fois : on réessaie sans rien dire, trois fois */
async function patiente(m,vaut,essai=0){const r=await o.demande(m);if(r.err==='vite'&&essai<4&&vaut()){await new Promise(f=>setTimeout(f,900+essai*700));return vaut()?patiente(m,vaut,essai+1):r}return r}
function tape(){clearTimeout(t);efface.hidden=!champ.value;if(pile.length){const m=pile.length;pile.length=0;if(o.histoire)history.go(-m);peint();corps.scrollTop=0}const s=champ.value.trim();if(s.length<2){n++;q='';R=null;filtre='';return peint()}t=setTimeout(cherche,s.length<3?600:320)}
async function cherche(){clearTimeout(t);const s=champ.value.trim();if(s.length<2||s===q&&R&&!R.err)return;q=s;const k=++n,vaut=()=>k===n;if(!R||R.err){R=null;peint()}else corps.classList.add('r-attend');
  const r=await patiente({t:'cherche',q:s},vaut);if(!vaut())return;if(r.ouvre){R=null;const[g,id]=r.ouvre;peint();return pousse({g,x:{id}})}R=r;R.pas={t:10,a:10,l:10};corps.scrollTop=0;peint()}
async function charge(v){const r=await patiente(v.g==='a'?{t:'artiste',i:v.x.id}:{t:'album',i:v.x.id},()=>pile.includes(v));v.R=r;v.pas={t:10,l:10,s:(r.res||[]).length};if(r.a)v.x=r.a;if(r.l){v.x={...r.l};for(const x of r.res)x.mi=r.mi}if(!r.err)voit(v.g,v.x);if(haut()===v)peint()}
/* la suite d'une liste, à la demande */
async function plus(b,m,range){b.disabled=true;b.textContent='…';const v=haut(),k=n,r=await patiente(m,()=>k===n&&haut()===v);if(k!==n||haut()!==v)return;if(r.err){b.disabled=false;b.textContent='Réessayer';return}range(r);peint(true)}
const ajoutes=(L,M)=>{for(const x of M||[])if(!L.some(y=>y.id===x.id))L.push(x)};

/* ---------- les dernières choses ouvertes ou ajoutées, sur ce téléphone ---------- */
const lisVus=()=>{try{return o.vus?JSON.parse(localStorage.getItem(o.vus)||'[]'):[]}catch(e){return[]}};
function voit(g,x){if(!o.vus||!x||!x.id)return;const{e,par,...y}=x;try{localStorage.setItem(o.vus,JSON.stringify([{g,x:y},...lisVus().filter(v=>v.x.id!==x.id)].slice(0,8)))}catch(e){}}

/* ---------- dessiner ---------- */
const sousTitre=x=>{const s=el('small');if(x.x){const e=el('i','r-e','E');e.setAttribute('aria-label','Paroles explicites');e.setAttribute('role','img');s.append(e)}s.append(x.ar+(x.d?' · '+duree(x.d):''));return s};
/* le bouton d'un titre dit où il en est, et change dès que la liste change */
const BOUTON={'':['plus','plus','Ajouter '],mien:['coche','pris','Retirer '],la:['coche','pris','Déjà dans la liste : '],autre:['coeur','c','Mettre un cœur à ']},REFUS={2:'Déjà passée',3:'Trop longue',4:'Paroles explicites'};
function bouton(d){const x=d._x,s=o.etat(x),non=s==='passee'?2:!s&&x.e>1?x.e:0,k=d._b+'|'+s+'|'+non+'|'+(s==='autre'&&o.aime&&o.aime(x));if(k===d._k)return;d._k=k;d.querySelector('.r-fin')?.remove();
  if(non){const e=el('em','r-fin',REFUS[non]);d.append(e);d.classList.add('r-non');return}d.classList.remove('r-non');
  const[ic,cl,mot]=BOUTON[s],b=rond(ic,mot+x.ti,e=>{e.stopPropagation();agit(d)},'r-fin '+cl);b.disabled=!!d._b||s==='la';if(s==='autre')b.setAttribute('aria-pressed',String(!!(o.aime&&o.aime(x))));if(d._b)b.classList.add('r-tourne');d.append(b)}
async function agit(d){if(d._b)return;const x=d._x,s=o.etat(x);if(s==='la'||s==='passee'||!s&&x.e>1)return;d._b=1;bouton(d);const r=await o.agit(x,s);d._b=0;if(!s&&r)voit('t',x);maj()}
function titre(x,rang){const d=el('div','titre'),s=el('span'),b=el('b','',x.ti);s.append(b,sousTitre(x));d.append(rang?el('i','r-rang',rang):image(x.mi),s);d._x=x;d.onclick=()=>{if(!o.etat(x))agit(d)};bouton(d);return d}
function maj(){for(const d of corps.querySelectorAll('.titre'))if(d._x)bouton(d)}
const voir=(g,x)=>()=>pousse({g,x}),genre=(g,x)=>g==='a'?'Artiste':x.g+(x.an?' · '+x.an:'');
function rangee(g,x){const b=el('button','r-ligne'+(g==='a'?' r-artiste':'')),s=el('span');s.append(el('b','',g==='a'?x.n:x.ti),el('small','',g==='a'?'Artiste':x.ar+' · '+genre(g,x)));b.append(image(x.im),s,svg('suite'));b.onclick=voir(g,x);return b}
function carte(g,x){const b=el('button','r-carte'+(g==='a'?' r-artiste':''));b.append(image(x.im),el('b','',g==='a'?x.n:x.ti),el('small','',genre(g,x)));b.onclick=voir(g,x);return b}
const bloc=(nom,L,cl)=>{const s=el('section',cl);s.append(el('h2','',nom),...L);return s},file=L=>{const d=el('div','r-file');d.append(...L);return d},grille=L=>{const d=el('div','r-grille');d.append(...L);return d};
const encore=(nom,f)=>{const b=el('button','r-plus',nom);b.onclick=()=>f(b);return b},attend=(k=6)=>Array.from({length:k},()=>{const d=el('div','r-os');d.append(el('i'),el('span'));return d});
const mot=(a,b,f)=>{const d=el('div','r-mot');d.append(el('b','',a));if(b)d.append(el('p','',b));if(f)d.append(encore('Réessayer',f));return d};

function accueil(){const V=lisVus(),L=[];if(V.length){const s=bloc('Tes dernières recherches',V.map(v=>v.g==='t'?titre(v.x):rangee(v.g,v.x)));s.append(encore('Effacer',()=>{try{localStorage.removeItem(o.vus)}catch(e){}peint()}));L.push(s)}
  if(o.idees){const d=el('div','r-idees');d.append(...IDS.map(i=>{const b=el('button','',i);b.onclick=()=>{champ.value=i;efface.hidden=false;champ.blur();cherche()};return b}));L.push(bloc('Pas d’idée ? Essaie…',[d]))}return L}
const IDS=o.idees?[...o.idees].sort(()=>Math.random()-.5).slice(0,10):[];
function meilleur(m){const g=m.g;if(g!=='t'){const b=el('button','r-mieux'+(g==='a'?' r-artiste':'')),s=el('span');s.append(el('b','',g==='a'?m.n:m.ti),el('small','',g==='a'?'Artiste':m.ar+' · '+m.gn));b.append(image(m.im),s,svg('suite'));b.onclick=voir(g,g==='a'?{id:m.id,n:m.n,im:m.im}:{...m,g:m.gn});return bloc('Meilleur résultat',[b],'r-un')}
  const d=titre(m);d.classList.add('r-mieux');return bloc('Meilleur résultat',[d],'r-un')}
function resultats(){const{res=[],ar=[],al=[],m,s={}}=R;if(R.err)return[mot(o.ERR[R.err]||o.ERR.muet,'',()=>{q='';cherche()})];if(!res.length&&!ar.length&&!al.length)return[mot('Rien trouvé pour « '+q+' »','Vérifie l’orthographe, ou écris le nom de l’artiste.')];
  const suite=y=>b=>plus(b,{t:'cherche',q,y,o:R.pas[y]},r=>{ajoutes(res,r.res);ajoutes(ar,r.ar);ajoutes(al,r.al);R.pas[y]+=10;R.s[y]=r.s[y]&&R.pas[y]<90});
  if(filtre){const y=filtre,L=y==='t'?res.map(x=>titre(x)):(y==='a'?ar:al).map(x=>rangee(y,x));if(s[y])L.push(encore('En voir plus',suite(y)));return L.length?L:[mot(y==='t'?'Aucun titre':y==='a'?'Aucun artiste':'Aucun album','')]}
  const T=res.filter(x=>!m||m.g!=='t'||x.id!==m.id),L=[],G=el('div','r-tete');if(m)G.append(meilleur(m));if(T.length){const b=bloc('Titres',T.slice(0,4).map(x=>titre(x)),'r-titres');if(T.length>4)b.append(encore('Voir tous les titres',()=>{filtre='t';corps.scrollTop=0;peint()}));G.append(b)}L.push(G);
  const A=ar.filter(x=>!m||m.g!=='a'||x.id!==m.id);if(A.length)L.push(bloc('Artistes',[file(A.map(x=>carte('a',x)))]));if(al.length)L.push(bloc('Albums',[file(al.map(x=>carte('l',x)))]));return L}
function page(v){const{x,R:r,g}=v,t=el('div','r-page'+(g==='a'?' r-artiste':'')),s=el('div');s.append(el('h1','',(g==='a'?x.n:x.ti)||'…'));if(g==='l')s.append(el('p','',x.ar||''),el('small','',x.g?genre('l',x)+(x.nb?' · '+x.nb+(x.nb>1?' titres':' titre'):''):''));else s.append(el('small','','Artiste'));t.append(image(x.im),s);
  if(!r)return[t,...attend()];if(r.err)return[t,mot(o.ERR[r.err]||o.ERR.muet,'',()=>{v.R=null;peint();charge(v)})];
  if(g==='l'){const L=r.res.map((x,i)=>titre(x,i+1));if(r.s)L.push(encore('En voir plus',b=>plus(b,{t:'album',i:x.id,o:v.pas.s},m=>{for(const y of m.res)y.mi=r.mi;v.pas.s+=50;ajoutes(r.res,m.res);r.s=m.s})));return[t,...L.length?L:[mot('Cet album n’est pas disponible.','')]]}
  const L=[t],T=v.tout?r.res:r.res.slice(0,5);if(T.length){const b=bloc('Titres',T.map(x=>titre(x)));if(!v.tout&&r.res.length>5)b.append(encore('En voir plus',()=>{v.tout=1;peint(true)}));else if(r.s.t)b.append(encore('En voir plus',b=>plus(b,{t:'artiste',i:x.id,y:'t',o:v.pas.t},m=>{v.tout=1;v.pas.t+=10;ajoutes(r.res,m.res);r.s.t=m.s.t&&v.pas.t<90})));L.push(b)}
  if(r.al.length){const b=bloc('Albums et singles',[grille(r.al.map(x=>carte('l',x)))]);if(r.s.l)b.append(encore('En voir plus',b=>plus(b,{t:'artiste',i:x.id,y:'l',o:v.pas.l},m=>{v.pas.l+=10;ajoutes(r.al,m.al);r.s.l=m.s.l})));L.push(b)}
  if(L.length<2)L.push(mot('Rien à écouter ici pour l’instant.',''));return L}
function peint(garde){const y=corps.scrollTop,v=haut();corps.classList.remove('r-attend');retour.hidden=!o.histoire&&!v;efface.hidden=!champ.value;filtres.hidden=!!v||!R||!!R.err||!(R.s&&(R.res.length||R.ar.length||R.al.length));for(const[f,b]of FILTRES)b.setAttribute('aria-pressed',String(f===filtre));
  corps.replaceChildren(...v?page(v):R?resultats():q?attend():accueil());if(garde)corps.scrollTop=y}
champ.oninput=tape;barre.onsubmit=e=>{e.preventDefault();champ.blur();cherche()};
/* le clavier se range dès qu'on fait défiler, comme dans Spotify */
corps.addEventListener('touchmove',()=>{if(document.activeElement===champ)champ.blur()},{passive:true});
peint();return{ouvre,ferme,vide,maj,champ,get ouverte(){return ouverte},get resus(){return R&&R.res||[]},get R(){return R},get pile(){return pile}}};
