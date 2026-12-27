/* L'atelier de la carte : l'hôte ajoute, modifie et retire des boissons et des ingrédients, sur l'écran qui tient le bar
   (Réglages, « Modifier la carte »). Ses retouches sont l'objet P décrit en bas de carte.js : ecran.js les garde dans ce navigateur
   (elles servent d'une soirée à l'autre) et les envoie aux téléphones et aux écrans qui recopient.
   - Une boisson ajoutée emprunte la photo d'une boisson d'origine : on la choisit dans la fiche.
   - Supprimer un ingrédient n'est pas dire « il n'y en a plus ce soir » (ça, c'est le décocher) : il quitte la liste pour de bon, et les
     boissons qui en ont besoin quittent la carte tant qu'on ne les a pas modifiées. Tout se remet en un geste. */
{
const $=i=>document.getElementById(i),el=MUR.el,copie=o=>JSON.parse(JSON.stringify(o)),cle=()=>'x'+Math.random().toString(36).slice(2,9).padEnd(7,'0');
const bt=(t,cl,f)=>{const b=el('button',cl||'',t);b.type='button';if(f)b.onclick=f;return b};
const lis=()=>copie(BARCHEF.P),garde=(N,mot)=>{BARCHEF.change(N);peint();if(mot)BARCHEF.dit(mot,5)};
const besoin=k=>CARTE.filter(b=>b.i.some(x=>x[2]===k&&!x[3])),cite=L=>L.length>2?L[0].n+', '+L[1].n+' et '+MUR.pl(L.length-2,'autre'):L.map(b=>b.n).join(' et ');
const touchee=()=>{const p=BARCHEF.P;return!!(Object.keys(p.st).length||p.sx.length||Object.keys(p.b).length||p.bx.length)};
let onglet='b';

/* ---------- la liste ---------- */
function ouvre(o){if(BARCHEF.suit)return BARCHEF.dit('La carte se modifie sur l’écran principal du bar.');if(o)onglet=o;peint();$('atelier').showModal();$('atelier').firstElementChild.scrollTop=0}
$('bCarte').onclick=()=>ouvre();
$('aOnglets').onclick=e=>{const b=e.target.closest('button');if(b){onglet=b.dataset.o;peint();$('atelier').firstElementChild.scrollTop=0}};
function vignette(k){const i=el('img');i.src=MUR.photo(k,1);i.alt='';i.loading='lazy';i.style.background=MUR.teinte(k);return i}
function peint(){for(const b of $('aOnglets').children)b.setAttribute('aria-pressed',String(b.dataset.o===onglet));const p=BARCHEF.P,m=BARCHEF.manque(),R=[];
  if(onglet==='b'){
    R.push(el('p','','Touche une boisson pour la modifier ou la retirer. Les invités voient la carte changer aussitôt sur leur téléphone.'),bt('+ Nouvelle boisson','vif',()=>fiche(null)));R[1].id='aNeuve';
    for(const[g,t]of RUBRIQUES){const L=CARTE.filter(b=>b.g===g);if(!L.length)continue;const d=el('div','aListe');
      for(const b of L){const x=bt('','aRang',()=>fiche(b.k)),tx=el('div'),abs=b.i.filter(q=>q[2]&&!q[3]&&ABSENT.has(q[2])),pas=b.i.filter(q=>q[2]&&!q[3]&&m.has(q[2]));
        const mot=abs.length?'Hors carte : il lui faut '+abs.map(q=>(NOM_STOCK[q[2]]||'un ingrédient').toLowerCase()).join(', ')+', supprimé':pas.length?'Pas ce soir : il manque '+pas.map(q=>(NOM_STOCK[q[2]]||'un ingrédient').toLowerCase()).join(', '):!ORIGINE[b.k]?'Ajoutée par toi':p.b[b.k]?'Modifiée par toi':'';
        tx.append(el('b','',b.n));if(mot)tx.append(el('small',abs.length?'alerte':'',mot));x.append(vignette(b.k),tx);x.dataset.k=b.k;d.append(x)}
      R.push(el('h2','',t),d)}
    if(p.bx.length){const d=el('div','aListe');for(const k of p.bx){const o=ORIGINE[k],x=el('div','aRang'),tx=el('div');tx.append(el('b','',o.n));x.append(vignette(k),tx,bt('Remettre','',()=>{const N=lis();N.bx=N.bx.filter(y=>y!==k);garde(N,o.n+' revient à la carte.')}));d.append(x)}R.push(el('h2','','Retirées de la carte'),d)}}
  else{
    R.push(el('p','','Touche un ingrédient pour le renommer ou le supprimer. S’il n’y en a simplement plus ce soir, décoche-le plutôt dans « Ce qu’il y a au bar ».'));
    STOCK.forEach(([t,L],g)=>{const d=el('div','aPuces');for(const[k,n]of L)d.append(Object.assign(bt(n,'',()=>ingredient(k)),{title:'Renommer ou supprimer'}));d.append(bt('+ Ajouter','plus',()=>ingredient(null,g)));R.push(el('h3','',t),d)});
    if(p.sx.length){const d=el('div','aPuces');for(const k of p.sx){const n=NOM_STOCK[k]||STOCK0K[k]?.[0]||'?';d.append(bt(n+' · remettre','barre',()=>{const N=lis();N.sx=N.sx.filter(y=>y!==k);garde(N,n+' revient dans la liste.')}))}R.push(el('h3','','Supprimés'),d)}}
  if(touchee()){const z=bt('Carte d’origine','',()=>{if(z.dataset.sur){garde({},'La carte d’origine est revenue.');return}z.dataset.sur=1;z.textContent='Touche encore pour tout effacer';setTimeout(()=>{delete z.dataset.sur;z.textContent='Carte d’origine'},5000)}),l=el('div','ligne');z.id='aZero';
    l.append(el('span','','Effacer toutes tes retouches et retrouver les 34 boissons du début'),z);R.push(el('h2','','Tout remettre comme au début'),l)}
  $('aCorps').replaceChildren(...R)}

/* ---------- un ingrédient : l'ajouter, le renommer, le supprimer ---------- */
let ing=null;
function ingredient(k,g,suite){const base=k&&STOCK0K[k],p=BARCHEF.P;ing={k,g:k?(p.st[k]?p.st[k][1]:base[1]):g|0,suite};
  $('aIngrT').textContent=k?'Modifier l’ingrédient':'Nouvel ingrédient';$('aIngrNom').value=k?NOM_STOCK[k]:'';$('aIngrSuppr').hidden=!k;
  $('aIngrG').hidden=!!base;$('aIngrG').replaceChildren(...STOCK0.map(([t],i)=>{const b=bt(t,'',()=>{ing.g=i;for(const x of $('aIngrG').children)x.setAttribute('aria-pressed',String(x===b))});b.setAttribute('aria-pressed',String(i===ing.g));return b}));
  const L=k?besoin(k):[];$('aIngrMot').textContent=L.length?'Il en faut pour '+cite(L)+'. Si tu le supprimes, '+(L.length>1?'ces boissons quittent':'cette boisson quitte')+' la carte.':k?'':'Il sera coché dans « Ce qu’il y a au bar », et tu pourras l’utiliser dans tes boissons.';$('aIngrMot').hidden=!$('aIngrMot').textContent;
  $('aIngr').showModal();$('aIngrNom').focus()}
$('aIngrNon').onclick=()=>$('aIngr').close();
$('aIngrF').onsubmit=e=>{e.preventDefault();const n=propre($('aIngrNom').value,LIM.nomStock);if(!n){$('aIngrNom').focus();return}const N=lis();let k=ing.k;
  if(!k){if(STOCK.reduce((s,[,L])=>s+L.length,0)>=LIM.stock-4)return BARCHEF.dit('La liste est pleine : supprime d’abord un ingrédient.');
    const pareil=Object.keys(NOM_STOCK).find(x=>NOM_STOCK[x].toLowerCase()===n.toLowerCase()&&!N.sx.includes(x));if(pareil){$('aIngr').close();BARCHEF.dit(NOM_STOCK[pareil]+' est déjà dans la liste.');return ing.suite&&ing.suite(pareil)}k=cle()}
  if(STOCK0K[k]&&n===STOCK0K[k][0])delete N.st[k];else N.st[k]=[n,ing.g];
  $('aIngr').close();garde(N,ing.k?'C’est noté.':n+' est ajouté au bar.');ing.suite&&ing.suite(k)};
$('aIngrSuppr').onclick=()=>{const k=ing.k,N=lis(),n=NOM_STOCK[k],L=besoin(k);
  /* un ingrédient ajouté dont plus aucune boisson ne parle disparaît tout à fait ; sinon on garde son nom, pour dire ce qui manque */
  if(!STOCK0K[k]&&!CARTE.some(b=>b.i.some(x=>x[2]===k)))delete N.st[k];else N.sx.push(k);
  $('aIngr').close();garde(N,L.length?n+' est supprimé. '+cite(L)+(L.length>1?' quittent':' quitte')+' la carte.':n+' est supprimé.')};

/* ---------- une boisson : la fiche ---------- */
let F=null;
function fiche(k){const b=k&&BOISSON[k];if(!k&&CARTE.length>=LIM.boissons)return BARCHEF.dit('La carte est pleine : retire d’abord une boisson.');
  F=b?{k,n:b.n,s:b.s,g:b.g,c:b.c?1:0,v:b.v,d:b.d,i:b.i.map(x=>[x[0],x[1],x[2],x[3]?1:0]),p:b.p.join('\n'),ph:imageDe(k)}:{k:'',n:'',s:0,g:'c',c:0,v:'Grand verre',d:'',i:[['','','',0],['','','',0]],p:'',ph:'spritz'};
  $('aFicheT').textContent=b?b.n:'Nouvelle boisson';dessine();$('aFiche').showModal();$('aFiche').firstElementChild.scrollTop=0;if(!b)$('aNom').focus()}
const champ=(id,v,max,ph)=>{const i=el('input');i.type='text';i.id=id;i.value=v;i.maxLength=max;i.placeholder=ph||'';return i},etiq=(t,...x)=>{const l=el('label','aChamp');l.append(el('span','',t),...x);return l};
const pastilles=(id,L,v,f)=>{const d=el('div','pastilles');d.id=id;for(const[k,t]of L){const b=bt(t,'',()=>{f(k);for(const x of d.children)x.setAttribute('aria-pressed',String(x===b))});b.dataset.v=k;b.setAttribute('aria-pressed',String(k===v));d.append(b)}return d};
function dessine(){const f=$('aForm'),b=F.k&&BOISSON[F.k],N=BARCHEF.P,R=[];
  /* la photo */
  const tete=el('div','aTete'),ph=vignette(F.ph),choix=el('div','aPhotos');ph.id='aPhoto';choix.id='aPhotos';choix.hidden=true;
  for(const o of CARTE0){const x=bt('','',()=>{F.ph=o.k;ph.src=MUR.photo(o.k,1);ph.style.background=MUR.teinte(o.k);for(const y of choix.children)y.setAttribute('aria-pressed',String(y===x));choix.hidden=true});x.dataset.k=o.k;x.title=o.n;x.setAttribute('aria-label','Photo : '+o.n);x.setAttribute('aria-pressed',String(o.k===F.ph));const i=el('img');i.alt='';i.loading='lazy';i.src='img/p/'+o.k+'.webp';i.style.background=TEINTES[o.k];x.append(i);choix.append(x)}
  const nom=champ('aNom',F.n,LIM.nom,'Le nom de la boisson');nom.oninput=()=>F.n=nom.value;
  const dr=el('div');dr.append(etiq('Nom',nom),Object.assign(bt('Changer la photo','',()=>{choix.hidden=!choix.hidden}),{id:'aPhotoB'}));tete.append(ph,dr);R.push(tete,choix);
  /* avec ou sans alcool, la rubrique */
  const rub=pastilles('aRub',RUBRIQUES,F.g,v=>{F.g=v;if(v==='s'&&!F.s){F.s=1;for(const x of $('aSans').children)x.setAttribute('aria-pressed',String(x.dataset.v==='1'))}});
  R.push(etiq('Alcool',pastilles('aSans',[['0','Avec alcool'],['1','Sans alcool']],String(F.s),v=>{F.s=+v;const g=F.s?'s':F.g==='s'?'c':F.g;F.g=g;for(const x of rub.children)x.setAttribute('aria-pressed',String(x.dataset.v===g))})),etiq('Rubrique de la carte',rub));
  const verre=champ('aVerre',F.v,LIM.verre,'Grand verre'),dl=el('datalist');dl.id='aVerres';for(const v of new Set(CARTE0.map(o=>o.v)))dl.append(Object.assign(el('option'),{value:v}));verre.setAttribute('list','aVerres');verre.oninput=()=>F.v=verre.value;
  const chaud=el('input');chaud.type='checkbox';chaud.id='aChaud';chaud.checked=!!F.c;chaud.onchange=()=>F.c=chaud.checked?1:0;const lc=el('label','aCoche');lc.append(chaud,'Servi chaud');
  const duo=el('div','aDuo');duo.append(etiq('Le verre',verre,dl),lc);R.push(duo);
  const phr=champ('aPhrase',F.d,LIM.phrase,'Une phrase qui donne envie');phr.oninput=()=>F.d=phr.value;R.push(etiq('En une phrase',phr));
  /* les ingrédients */
  const li=el('div');li.id='aIngrL';const lignes=()=>{li.replaceChildren(...F.i.map((x,n)=>{const r=el('div','aLigne'),d=champ('',x[0],LIM.dose,'4 cl'),t=champ('',x[1],LIM.texte,'de quoi ?'),s=el('select'),c=el('input'),lf=el('label','aCoche'),suppr=bt('×','rond',()=>{F.i.splice(n,1);lignes()});
      d.className='dose';d.setAttribute('aria-label','Dose');d.oninput=()=>x[0]=d.value;t.className='quoi';t.setAttribute('aria-label','Ingrédient');t.oninput=()=>x[1]=t.value;suppr.setAttribute('aria-label','Enlever cette ligne');
      s.setAttribute('aria-label','À cocher au bar');s.append(new Option('Toujours là : rien à cocher',''));STOCK.forEach(([tg,L])=>{const og=el('optgroup');og.label=tg;for(const[k,nm]of L)og.append(new Option(nm,k));s.append(og)});
      if(x[2]&&!STOCK.some(([,L])=>L.some(y=>y[0]===x[2])))s.append(new Option((NOM_STOCK[x[2]]||'Ingrédient')+' (supprimé)',x[2]));s.append(new Option('+ Nouvel ingrédient…','+'));s.value=x[2];
      s.onchange=()=>{if(s.value==='+'){s.value=x[2];return ingredient(null,0,k=>{x[2]=k;if(!x[1])x[1]=NOM_STOCK[k].toLowerCase();lignes()})}x[2]=s.value;if(!x[1]&&x[2]){x[1]=NOM_STOCK[x[2]].toLowerCase();t.value=x[1]}};
      c.type='checkbox';c.checked=!!x[3];c.onchange=()=>x[3]=c.checked?1:0;lf.append(c,'Facultatif');r.append(d,t,s,lf,suppr);return r}));
    plus.hidden=F.i.length>=LIM.ingr};
  const plus=bt('+ Un ingrédient','',()=>{F.i.push(['','','',0]);lignes();li.lastChild.querySelector('.dose').focus()});plus.id='aPlus';
  R.push(el('h2','','Les ingrédients'),el('p','aide','La dose, l’ingrédient, puis ce qu’il faut avoir coché au bar pour pouvoir servir ce verre. Un ingrédient facultatif n’empêche jamais de le servir.'),li,plus);lignes();
  /* les gestes */
  const ta=el('textarea');ta.id='aGestes';ta.rows=5;ta.value=F.p;ta.placeholder='Remplis le verre de glaçons.\nVerse le jus, puis le sirop.\nRemue une fois.';ta.oninput=()=>F.p=ta.value;
  R.push(el('h2','','La recette, geste par geste'),el('p','aide','Un geste par ligne, '+LIM.gestes+' au plus, courts : ils s’affichent en grand au mur et sur le téléphone de celui qui prépare.'),ta);
  /* enregistrer, retirer */
  const bas=el('div','ligne aBas');bas.style.justifyContent='flex-start';bas.append(Object.assign(bt('Enregistrer','vif'),{type:'submit',id:'aGarde'}));
  if(b){const o=ORIGINE[F.k];bas.append(Object.assign(bt(o?'Retirer de la carte':'Supprimer cette boisson','',()=>{const M=lis();if(o)M.bx.push(F.k);else delete M.b[F.k];$('aFiche').close();garde(M,b.n+(o?' est retirée de la carte. Tu peux la remettre quand tu veux.':' est supprimée.'))}),{id:'aSuppr'}));
    if(o&&N.b[F.k])bas.append(Object.assign(bt('Recette d’origine','',()=>{const M=lis();delete M.b[F.k];$('aFiche').close();garde(M,o.n+' retrouve sa recette d’origine.')}),{id:'aOrigine'}))}
  R.push(bas,Object.assign(el('p','alerte'),{id:'aErreur',hidden:true}));f.replaceChildren(...R)}
const erreur=(t,e)=>{$('aErreur').textContent=t;$('aErreur').hidden=false;e&&e.focus()};
$('aForm').onsubmit=e=>{e.preventDefault();const k=F.k||cle(),o={n:F.n,s:F.s,g:F.g,c:F.c,v:F.v,d:F.d,i:F.i.filter(x=>propre(x[1],LIM.texte)),p:F.p.split('\n'),ph:F.ph};
  if(!propre(F.n,LIM.nom))return erreur('Donne un nom à la boisson.',$('aNom'));if(!o.i.length)return erreur('Il faut au moins un ingrédient : écris ce qu’on verse dans le verre.',$('aIngrL').querySelector('.quoi'));
  if(CARTE.some(b=>b.k!==k&&b.n.toLowerCase()===propre(F.n,LIM.nom).toLowerCase()))return erreur('Une boisson porte déjà ce nom.',$('aNom'));
  const G=o.p.map(x=>propre(x,999)).filter(Boolean),long=G.find(x=>x.length>LIM.geste);if(G.length>LIM.gestes)return erreur(LIM.gestes+' gestes au plus, pour que la recette se lise de loin : regroupes-en deux.',$('aGestes'));
  if(long)return erreur('Ce geste est trop long pour se lire au mur ('+LIM.geste+' lettres au plus) : « '+long.slice(0,40)+'… »',$('aGestes'));
  const b=boissonPropre(o,k);if(!b)return erreur('Cette boisson ne peut pas être enregistrée telle quelle.');const N=lis();
  /* une boisson d'origine remise exactement comme au début n'est plus « modifiée » */
  if(ORIGINE[k]&&JSON.stringify(b)===JSON.stringify(boissonPropre(ORIGINE[k],k)))delete N.b[k];else N.b[k]=b;
  $('aFiche').close();garde(N,F.k?b.n+' est enregistrée.':b.n+' est à la carte.')};
/* un clic à côté de la fiche ne la ferme pas : on perdrait ce qu'on vient d'écrire */
$('aFiche').addEventListener('click',e=>{if(e.target===$('aFiche'))e.stopImmediatePropagation()},true);$('aAnnule').onclick=()=>$('aFiche').close();
$('aIngr').addEventListener('click',e=>{if(e.target===$('aIngr'))$('aIngr').close()});
window.ATELIER={ouvre};
}
