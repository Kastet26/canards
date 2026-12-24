/* Les Oscars de la soirée, l'écran : il relie les morceaux. Règles dans moteur.js, décor dans scene.js, sons dans sons.js.

   Un écran tient les urnes (le « chef ») : il garde les voix dans son navigateur, répond aux téléphones et mène la cérémonie.
   Les autres écrans recopient : ouverts avec #suit=CODE (réglages, « Ouvrir sur un autre écran »), ils montrent la même chose au même moment.
   Personne ne voit les scores avant l'enveloppe : ni le mur, ni les téléphones, ni les écrans qui recopient.
   Les messages passent chiffrés par la clé de la soirée (lib/applis.js) ; un téléphone qui n'a pas la clé est servi en clair.

   Sujets, sous jeuxausol-oscars-v1/<code> : /j/<id> présence des téléphones, /a/<id> demandes (jamais de champ n ni c : ce sont le prénom et la couleur de l'invité), /r/<id> réponses, /e état, /l catégories et invités. */
{
const $=i=>document.getElementById(i),el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;if(t==='button')e.type='button';return e};
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}},ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){return null}};
const now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),CODE=/^[A-Z]{4}$/,LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
const TX=OSCARS_TEXTES,coul=i=>(COULEURS[i]||COULEURS[0])[1],pl=(n,s,p)=>n+' '+(n>1?(p||s+'s'):s),PARAM=new URLSearchParams(location.search);
const svg=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox','0 0 512 512');p.setAttribute('d',ICONES[n]||ICONES['star-medal']);s.append(p);return s};
const medaille=(ic,m)=>{const d=el('div','medaille'),s=el('span');s.append(svg(ic));d.append(s);if(m)d.style.setProperty('--m',m);return d};
const taille=t=>t.length<=17?'titre or':t.length<=27?'titre or moyen':'titre or petit';

/* ---------- comment cette page a été ouverte ---------- */
{const h=new URLSearchParams(location.hash.slice(1)),s=(h.get('suit')||'').toUpperCase();if(CODE.test(s))ss('os_suit',s);
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);addEventListener('hashchange',()=>location.reload())}
let suit=ss('os_suit');if(!CODE.test(suit||''))suit='';
let code=suit||ls('os_code');if(!CODE.test(code||'')){code=gen();ls('os_code',code)}
const MOI='mur'+Math.random().toString(36).slice(2,9).padEnd(7,'0'),depuis=Date.now(),CADRE=window.parent!==window;
let role=suit?'copie':'cherche',M=null,E=null,L={c:[],g:[]},C=null,relaisOk=-1,vuE=0,recuE=0,visible=true;
if(suit)APPLIS.copie=true;
let REG={};try{REG=JSON.parse(ls('os_reg')||'{}')||{}}catch(e){}

/* ---------- relais ---------- */
const clients=[],J=new Map(),presents=()=>{const T=now();let n=0;for(const p of J.values())if(T-p.vu<14)n++;return n};
const pub=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(suj,s,{qos:0})};
let clair=-99;
async function emet(g,m,enClair){const t=SUJET+code+g;if(C&&enClair!==true)pub(t,{x:await C.ecrit(m)});if(!C||enClair||(enClair===undefined&&now()-clair<30))pub(t,m)}
async function relie(){C=await APPLIS.coffre('oscars');const S=['/j/+','/a/+','/e','/l','/r/'+MOI].map(g=>SUJET+code+g);
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,S,recoit,e=>{if(e!=='ok')return;if(relaisOk<0||i<relaisOk){relaisOk=i;lien()}if(role==='cherche')setTimeout(devientChef,2500);if(role==='copie')demande({t:'salut'})})));
  setTimeout(devientChef,7000)}
async function recoit(t,m){if(!m||typeof m!=='object')return;const g=t.slice((SUJET+code).length);let chiffre=false;
  if(typeof m.x==='string'){if(!C)return;m=await C.lit(m.x);if(!m||typeof m!=='object')return;chiffre=true}else if(C&&(g==='/e'||g==='/l'||g.startsWith('/r/')))return;
  if(g==='/e'){if(m.de!==MOI)autre(m);return}
  if(g==='/l'){if(role==='copie'&&Array.isArray(m.c)&&Array.isArray(m.g))surListe(m);return}
  if(g.startsWith('/r/')){const a=attente.get(m.k);if(a){attente.delete(m.k);a.fin(m)}return}
  if(role!=='chef'||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;if(!chiffre)clair=now();
  const ecran=m.id.length===10&&m.id.startsWith('mur');let p=J.get(m.id);if(!p){if(J.size>=160)return;p={id:m.id,fait:new Map(),ecran};J.set(m.id,p)}
  if(!ecran){p.vu=now();p.n=m.n;p.c=m.c|0;if(typeof m.n==='string'&&m.n.trim())M.bonjour(m)}
  if(g.startsWith('/a/')&&typeof m.k==='string'&&m.k.length<20)commande(p,m,chiffre)}
/* un téléphone répète sa demande tant qu'il n'a pas de réponse : on n'agit qu'une fois, mais on répond à chaque fois */
function commande(p,m,chiffre){if(p.fait.has(m.k)){const r=p.fait.get(m.k);if(r)emet('/r/'+p.id,r,!chiffre);return}
  let r;try{r=Object.hasOwn(ACTIONS,m.t)?ACTIONS[m.t](p,m):{err:'inconnu'}}catch(e){console.warn(e);r={err:'panne'}}r={k:m.k,...r};
  p.fait.set(m.k,r);if(p.fait.size>60)p.fait.delete(p.fait.keys().next().value);emet('/r/'+p.id,r,!chiffre)}
const ACTIONS={
  salut:()=>{setTimeout(()=>{liste();etat(true)},50);return{ok:1}},
  bonjour:p=>({ok:1,b:M.bulletin(p.id)}),
  vote:(p,m)=>M.vote(p.id,m.q,typeof m.p==='string'?m.p:''),
  propose:(p,m)=>M.propose(p,m.ti,m.de),
  ajoute:(p,m)=>M.ajoute(m.nom,p.id),
  dep:(p,m)=>M.departage(p.id,m.p),
  bravo:(p,m)=>{bravo(clamp(m.g|0,0,2),p.c|0,clamp(m.nb|0,1,5));return{ok:1}},
  ordre:(p,m)=>p.ecran?fais(String(m.o)):{err:'non'}};
/* l'écran qui recopie pose ses demandes comme un téléphone */
const attente=new Map();
function demande(m,s=10){return new Promise(fin=>{const k=Math.random().toString(36).slice(2,12),f=()=>emet('/a/'+MOI,{id:MOI,...m,k});attente.set(k,{fin,e:now()+s,t:now(),f});f()})}

/* ---------- qui tient les urnes ? ---------- */
function devientChef(){if(role!=='cherche')return;role='chef';
  M=OSCARS.cree({lis:()=>JSON.parse(ls('os_etat')||'null'),ecris:s=>ls('os_etat',JSON.stringify(s)),reglages:REG});
  M.sur((e,d)=>{
    if(e==='liste'){liste();etat(true);if($('fiche').open)peintFiche()}
    else if(e==='etat')etat(true);
    else if(e==='vote'){if(now()-tVote>7){tVote=now();fil(d.p.n+' a voté')}}
    else if(e==='arrive')fil(d.n+' rejoint le jury');
    else if(e==='propose')fil(d.parN+' propose une catégorie : '+d.ti);
    else if(e==='ouvre')fil('Nouvelle catégorie : '+d.ti);
    else if(e==='rebond'){const c=M.S.cats.find(c=>c.k===d.k);if(c)fil((d.t==='egal'?'Égalité parfaite en tête · ':'Changement en tête · ')+c.ti)}
    else if(e==='etape'){etat(true)}
    else if(e==='fin'){etat(true);musique(true)}});
  L=M.listes();connus=new Set(L.c.map(c=>c[0]));liste();etat(true);lien();if($('fiche').open)peintFiche()}
let tVote=-99;
/* un autre écran parle avec le même code : le plus ancien tient les urnes, l'autre recopie */
function autre(m){if(typeof m.ph!=='string')return;
  if(role==='cherche'||(role==='chef'&&m.dp<depuis)){role='copie';APPLIS.copie=true;M=null;demande({t:'salut'})}
  if(role!=='copie')return;E=m;vuE=now();recuE=performance.now();applique()}
function recopie(c){ss('os_suit',c);location.reload()}

/* ---------- ce que voient les téléphones et les écrans qui recopient ---------- */
let derE=0,derL=0,FIL=[],nFil=0,BV=[],nBv=0;
function fil(t){FIL.push({i:++nFil,t});if(FIL.length>4)FIL.shift();etat(true)}
function etat(force){if(role!=='chef')return;const T=now();E={...M.vue(),np:presents(),de:MOI,dp:depuis,fil:FIL.slice(-2),bv:BV.slice(-10)};recuE=performance.now();applique();if(!force&&T-derE<1.5)return;derE=T;emet('/e',E)}
function liste(){if(role!=='chef')return;derL=now();surListe(M.listes());emet('/l',L)}
/* une catégorie qu'on n'avait pas encore vue : elle a droit à son affiche */
let connus=null;function surListe(l){L=l;if(connus)for(const c of l.c)if(!connus.has(c[0])){file.push({t:'cat',k:c[0],neuf:1});diapo.fin=Math.min(diapo.fin,now()+1.5)}connus=new Set(l.c.map(c=>c[0]));if(E)applique()}
const cat=k=>L.c.find(c=>c[0]===k);

/* ---------- les ordres : boutons, flèches du clavier, écran qui recopie ---------- */
/* contre le double appui : dans les quatre premières secondes de l'appel, on ne commence pas tout de suite */
let tAppelLance=-99;
function fais(o){if(!M)return{err:'non'};if(o==='appel')tAppelLance=now();else if(o==='lance'&&M.S.ph==='appel'&&now()-tAppelLance<4)return{err:'vite'};
  const r=o==='appel'?M.appel():o==='annule'?M.annule():o==='lance'?M.lance():o==='suite'?{ok:M.suite()}:o==='retour'?{ok:M.retour()}:{err:'inconnu'};
  if(r.err==='vide')dit('Pas encore de voix : la cérémonie attendra.');return r}
const VITE='Les deux minutes viennent de commencer. Touche encore dans un instant pour commencer tout de suite.';
async function ordre(o){if(role==='chef'){const r=fais(o);if(r.err==='vite')dit(VITE);return r}if(role==='copie'){const r=await demande({t:'ordre',o},6);if(r.err==='vide')dit('Pas encore de voix : la cérémonie attendra.');if(r.err==='vite')dit(VITE);return r}}
const suiteDe=()=>E&&(E.ph==='votes'?'appel':E.ph==='appel'?'lance':E.ph==='ceremonie'?'suite':''),retourDe=()=>E&&(E.ph==='appel'?'annule':E.ph==='ceremonie'?'retour':'');
const nomRetour=()=>E.ph==='appel'?'Annuler':E.cer&&E.cer.e==='ouverture'?'Rouvrir les urnes':'Prix précédent';
GEOGAME.commandes({actif:()=>!!suiteDe(),suite(){ordre(suiteDe())},get retour(){return retourDe()?()=>ordre(retourDe()):undefined},nom:()=>E.ph==='votes'?'Lancer la cérémonie':E.ph==='appel'?'Commencer tout de suite':'La suite',nomRetour});

/* ---------- la musique du juke-box se tait pendant la cérémonie ---------- */
let tenue=false;
async function musique(rend){if(role!=='chef'||!window.SPOT||!SPOT.on)return;if(rend){if(tenue){tenue=false;SPOT.libre()}return}if(!M.REG.pause||tenue)return;
  try{const m=await SPOT.morceau();if(m&&m.joue&&M&&M.S.ph==='ceremonie'&&!tenue){tenue=true;SPOT.voulu=true;SPOT.veut(false)}}catch(e){}}

/* ---------- mise en page ---------- */
let K=null;
function mesure(){const W=innerWidth,H=innerHeight,u=Math.min(H/100,W/(H>W*1.05?62:172));K=SCENE.cadre(W,H);const r=document.documentElement.style;r.setProperty('--u',u+'px');
  document.body.classList.toggle('debout',K.debout);r.setProperty('--cl',Math.round(K.x+K.l*.5+u*5)+'px');r.setProperty('--zh',Math.max(u*26,K.haut-u*13)+'px');
  const c=$('confettis');c.width=Math.round(W*.6);c.height=Math.round(H*.6)}
addEventListener('resize',mesure);
function qr(cv,txt){const q=qrcode(0,'M');q.addData(txt);q.make();const n=q.getModuleCount(),k=8;cv.width=cv.height=n*k;const x=cv.getContext('2d');x.fillStyle='#1c0c0f';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))x.fillRect(c*k,r*k,k,k)}
const ICIURL=()=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,'');let adresse='';
function lien(){if(relaisOk<0)return;const r=PARAM.get('relais');adresse=ICIURL()+'m.html'+paramsManette(r)+APPLIS.ancre(code,relaisOk);qr($('qr'),adresse);$('aide').textContent='Scanne avec ton téléphone'}
$('aide').textContent='Connexion…';

/* ---------- les affiches de la soirée ---------- */
let diapo={cle:'',fin:0,maj:null},file=[],iSeq=-1,vueA=null;
const heure=t=>{const d=new Date(t);return d.getHours()+' h '+String(d.getMinutes()).padStart(2,'0')},mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function pose(zone,n){for(const v of[...zone.children]){if(v.classList.contains('sort'))continue;v.classList.add('sort');setTimeout(()=>v.remove(),720)}n.classList.add('vue','entre');zone.append(n);n.offsetWidth;n.classList.remove('entre');return n}
function chiffres(...P){const p=el('p','chiffres');P.forEach((x,i)=>{if(i)p.append(' · ');if(Array.isArray(x)){p.append(el('b','',String(x[0])),' '+x[1])}else p.append(x)});return p}
function prochaine(){if(E.ph==='appel')return{t:'appel'};if(E.ph==='palmares')return{t:'pal'};if(file.length)return file.shift();
  const seq=[{t:'accueil'}];E.c.forEach((c,i)=>{seq.push({t:'cat',k:c[0]});if(i%3===2&&i<E.c.length-1)seq.push({t:'sommaire'})});if(E.c.length>1)seq.push({t:'sommaire'});iSeq=(iSeq+1)%seq.length;return seq[iSeq]}
const AFF={
  accueil(){const n=el('div');n.append(el('p','sur','Ce soir, le jury, c’est vous'),el('h2','titre or moyen','Qui mérite une statuette ?'),el('p','dit','Scanne le code et vote en secret, catégorie par catégorie. Les enveloppes s’ouvriront à la cérémonie.'));const c=el('div');n.append(c);
    return{n,d:13,maj(){c.replaceChildren(E.n?chiffres([E.n,E.n>1?'jurés':'juré'],[E.nv,'voix dans l’urne']):chiffres('Qui sera le premier juré ?'))}}},
  cat(s){const c=cat(s.k),e=E.c.find(x=>x[0]===s.k);if(!c||!e)return null;const n=el('div'),t=el('div','tete'),d=el('div'),su=el('p','sur');
    su.append(el('b','',s.neuf?'Nouveau':'Catégorie'),s.neuf?(c[4]?'Proposée par '+c[4]:'Elle vient de s’ouvrir'):(c[4]?'Proposée par '+c[4]:(E.c.indexOf(e)+1)+' sur '+(E.c.length+E.reste)));
    d.append(su,el('h2',taille(c[1]),c[1]));t.append(medaille(c[3]),d);n.append(t);if(c[2])n.append(el('p','dit',c[2]));const z=el('div');z.style.cssText='display:flex;flex-direction:column;align-items:flex-start;gap:calc(var(--u)*2)';n.append(z);
    if(s.neuf){SONS.joue('ting',.5);regarde(14)}
    return{n,d:s.neuf?14:11.5,maj(){const e=E.c.find(x=>x[0]===s.k);if(!e)return;const b=el('p','bandeau'+(e[3]==='egal'||e[3]==='serre'?' vif':''),TX.TENSION[e[3]]||'');z.replaceChildren(...(e[1]?[chiffres([e[1],'voix'],[e[2],e[2]>1?'noms en lice':'nom en lice'])]:[]),b)}}},
  sommaire(){const n=el('div');n.append(el('p','sur','Les urnes sont ouvertes'));const u=el('ul','liste'),c=el('div');n.append(u,c);
    return{n,d:12,maj(){u.className='liste'+(E.c.length<=5?' peu':'');u.replaceChildren(...E.c.slice(-10).map(e=>{const c=cat(e[0]),li=el('li');if(!c)return li;li.append(medaille(c[3]),el('span','',c[1]),el('em','',e[1]?e[1]+' voix':'à vous'));return li}));
      c.replaceChildren(E.reste?chiffres([E.reste,E.reste>1?'catégories encore sous scellés':'catégorie encore sous scellés'],...(E.pr>50?['la prochaine dans '+pl(Math.round(E.pr/60),'minute')]:[])):chiffres('Toutes les catégories sont ouvertes'))}}},
  appel(){const n=el('div'),c=el('p','compte or');n.append(el('p','sur','Dernières voix !'),el('h2','titre or petit','La cérémonie commence dans'),c,el('p','dit','Les urnes vont fermer. Tout le monde devant l’écran !'));
    return{n,d:1e9,maj(){const r=Math.max(0,E.ta-(performance.now()-recuE)/1000);c.textContent=mmss(Math.ceil(r))}}},
  pal(){const n=el('div');n.append(el('p','sur','Le palmarès'),palmares(E.pal),el('p','chiffres','Une nouvelle édition ? Elle se lance dans les réglages.'));return{n,d:1e9}}};
function palmares(P){const u=el('ul','palmares'+(P.length>8?' long':P.length<=5?' court':''));P.forEach((x,i)=>{const li=el('li',x[3]?'gp':''),d=el('div');li.style.setProperty('--d',i*.12+'s');d.append(el('small','',x[0]),el('b','',x[2].map(g=>g[1]).join(' et ')||'…'));li.append(medaille(x[1]),d);u.append(li)});return u}
function tourne(){if(!E||E.ph==='ceremonie')return;const T=now(),forcee=E.ph==='appel'?'appel':E.ph==='palmares'?'pal:'+E.pal.length:'';
  if(forcee?diapo.cle!==forcee:(T>=diapo.fin||diapo.cle==='appel'||diapo.cle.startsWith('pal'))){let s,a=null,n=0;do{s=prochaine();a=AFF[s.t](s)}while(!a&&n++<30);if(!a)return;
    diapo={cle:forcee||s.t+(s.k||''),fin:T+a.d*(M?M.REG.lect:1),maj:a.maj};pose($('affiche'),a.n)}
  if(diapo.maj)diapo.maj()}

/* ---------- la cérémonie ---------- */
let cleCer='',majCer=null,minuteurs=[];
const plus=(f,s)=>minuteurs.push(setTimeout(f,s*1000)),ecoule=()=>E.cer?(E.cer.r+(performance.now()-recuE))/1000:0;
function plaque(g,d){const p=el('div','plaque'),i=el('i');i.style.setProperty('--c',coul(g[2]));p.style.setProperty('--d',d+'s');p.append(i,el('span','',g[1]));return p}
function enveloppe(p,ouverte){const e=el('div','env'),r=el('div','rabat'),s=el('div','sceau'),c=el('div','carton');s.append(svg('beveled-star'));r.append(s);
  if(p&&p.g){const noms=p.g.map(g=>g[1]).join(' et '),b=el('b',noms.length>20?'tres':noms.length>11?'long':'');const i=el('i');i.style.setProperty('--c',coul(p.g[0][2]));b.append(i,noms);
    c.append(el('small','',p.ti),b);const m=p.g.length>1?'Statuette partagée':p.dp?'La salle a tranché':p.sort?'Le sort a tranché':'';if(m)c.append(el('em','',m))}
  e.append(el('div','dos'),c,el('div','poche'),r);if(ouverte)e.classList.add('pose');return e}
function entete(p,t){const s=el('p','sur');s.append(el('b','',p.ti),t);return s}
function peintCer(){const c=E.cer,p=c.p,cle=c.i+':'+c.e;if(cle===cleCer){if(majCer)majCer();return}
  const frais=ecoule()<2.5,avant=cleCer;cleCer=cle;majCer=null;minuteurs.forEach(clearTimeout);minuteurs=[];SONS.coupe('discours');
  const n=el('div');let amb='titre';SCENE.teinte(null);
  if(c.e==='ouverture'){n.className='centre';amb='ouverture';n.append(el('p','sur','Mesdames et messieurs, voici'),el('h2','titre or','Les Oscars de la soirée'),el('p','dit','Cérémonie du '+new Date(E.ed).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})+' · '+pl(c.np,'statuette')+' à remettre'));
    if(frais){SONS.joue('ouverture',.9);plus(()=>confettis(120),.6)}}
  else if(c.e==='titre'){const t=el('div','tete'),d=el('div'),s=el('p','sur');s.append(el('b','',p.gp?'Prix final':'Prix '+(c.i+1)+' sur '+c.np),p.gp?'Le plus attendu':'La statuette');d.append(s,el('h2',taille(p.ti),p.ti));t.append(medaille(p.ic,17),d);
    n.style.justifyContent='center';n.append(t,el('p','dit',p.de||''));if(p.parN)n.append(chiffres('Une catégorie proposée par '+p.parN));if(frais)SONS.joue('categorie',.8)}
  else if(c.e==='nommes'){const pas=(c.d/1000-3)/Math.max(1,p.nom.length),z=el('div','nommes'+(p.nom.length>4?' serre':'')),m=el('div','milieu');
    p.nom.forEach((g,i)=>{const d=Math.max(0,1.2+i*pas-ecoule());z.append(plaque(g,d));if(frais)plus(()=>SONS.joue('nomme',.7),d)});m.append(z);
    n.append(entete(p,p.nom.length>1?'Les nommés sont…':'Un seul nom est sorti des urnes…'),m)}
  else if(c.e==='egalite'||c.e==='depart'){amb='suspense';const z=el('div','nommes'+(p.tete.length>4?' serre':'')),m=el('div','milieu');p.nom.filter(g=>p.tete.includes(g[0])).forEach((g,i)=>z.append(plaque(g,avant.endsWith('egalite')?0:i*.25)));
    if(c.e==='egalite'){n.append(entete(p,'Coup de théâtre'),el('h2','titre or moyen','Égalité parfaite !'),el('p','dit','Impossible de les départager… C’est la salle qui tranche. Sortez vos téléphones !'));m.append(z);n.append(m);if(frais)SONS.joue('egalite',.8)}
    else{const j=el('div','jauge'),b=el('i'),v=el('div');j.append(b);m.append(z,j,v);n.append(entete(p,'La salle départage'),el('p','dit','Votez sur vos téléphones : quinze secondes !'),m);let der=99;
      majCer=()=>{const r=clamp(1-ecoule()*1000/E.cer.d,0,1),s=Math.ceil(r*E.cer.d/1000);b.style.transform='scaleX('+r+')';v.replaceChildren(chiffres([E.cer.p.nd||0,'voix']));if(s<der&&s<=5&&s>0)SONS.joue('tic',.6);der=s}}}
  else if(c.e==='enveloppe'){amb='suspense';const m=el('div','milieu'),e=enveloppe(null);e.classList.add('attend');m.append(e);n.append(entete(p,'L’enveloppe'),el('p','dit','Et la statuette est attribuée à…'),m);if(frais)SONS.joue('roulement',.9)}
  else if(c.e==='gagnant'){amb='triomphe';SCENE.teinte(coul(p.g[0][2]));const m=el('div','milieu'),e=enveloppe(p,!frais);m.append(e);n.append(entete(p,p.g.length>1?'Statuette partagée':p.gp?'Le plus de voix de la soirée':''),m);
    if(frais){plus(()=>e.classList.add('ouvre'),.08);SONS.joue('gagnant',1);plus(()=>{SONS.joue('bravo',.75);confettis(200);SCENE.eclair(1);flashs(12)},.85)}}
  else if(c.e==='discours'){amb='discours';SCENE.teinte(coul(p.g[0][2]));const d=el('div','discours'),x=el('div'),t=el('p','temps or'),m=el('div','milieu'),e=enveloppe(p,true);e.classList.add('petite');
    x.append(el('p','sur','Discours imposé pour '+p.g.map(g=>g[1]).join(' et ')),el('p','quoi',p.dis[0]));d.append(medaille(p.dis[1]),x,t);m.append(e);n.append(d,m);let sorti=!frais&&ecoule()>18;if(frais)SONS.boucle('discours',.34);
    majCer=()=>{const r=Math.max(0,E.cer.d/1000-ecoule());t.textContent=Math.ceil(r);if(r<4.2&&!sorti){sorti=true;SONS.coupe('discours',1.2);SONS.joue('sortie',.8)}}}
  else if(c.e==='final'){amb='triomphe';n.append(el('p','sur','Clap de fin'),el('h2','titre or moyen','Bravo à tous !'),el('p','dit','Tous les lauréats devant l’écran pour la photo.'),palmares(c.pal||[]));if(frais){SONS.joue('final',.9);plus(()=>{SONS.joue('bravo',.7);confettis(260);flashs(16)},.5)}}
  SCENE.ambiance(amb,c.e==='gagnant'?5:1.8);pose($('cer'),n);if(majCer)majCer()}

/* ---------- tout ce qui dépend de l'état ---------- */
let phase='',filVu=0,tFil=0,bvVu=0,tRegarde=0;
function applique(){if(!E)return;const cer=E.ph==='ceremonie';document.body.classList.toggle('ceremonie',cer);document.body.classList.toggle('fin',cer&&E.cer.e==='final');document.body.classList.toggle('pal',E.ph==='palmares');$('cer').hidden=!cer;$('affiche').hidden=cer;
  if(E.ph!==phase){const av=phase;phase=E.ph;if(cer){$('affiche').replaceChildren();diapo={cle:'',fin:0,maj:null};musique(false)}else{$('cer').replaceChildren();cleCer='';minuteurs.forEach(clearTimeout);SONS.coupe('discours');SCENE.teinte(null);SCENE.ambiance(E.ph==='appel'?'appel':'soiree',1.2);diapo.fin=0;musique(true)}
    if(E.ph==='appel'){SONS.joue('ting',.6);regarde(60,1)}if(av&&(av==='ceremonie'||av==='appel')&&!cer&&E.ph!=='appel')regarde(E.ph==='palmares'?40:0)}
  if(cer)peintCer();
  $('infos').textContent=cer?(E.cer.e==='final'?'':'Prix '+Math.min(E.cer.i+1,E.cer.np)+' sur '+E.cer.np):E.ph==='palmares'?'Édition du '+new Date(E.ed).toLocaleDateString('fr-FR',{day:'numeric',month:'long'}):(E.hc?'Cérémonie à '+heure(E.hc):E.nv?pl(E.nv,'voix','voix')+' dans l’urne':'');
  for(const f of E.fil||[])if(f.i>filVu){filVu=f.i;$('fil').textContent=f.t;$('fil').style.opacity=1;tFil=now()}
  for(const b of E.bv||[])if(b[0]>bvVu){bvVu=b[0];if(role!=='chef')envols(b[1],b[2],b[3])}
  boutons()}
function bravo(g,c,n){BV.push([++nBv,g,c,n]);if(BV.length>20)BV.shift();bvVu=nBv;envols(g,c,n);etat(true)}
/* dans la page « ensemble » de la tablette : demander à passer devant, et se taire quand on est derrière */
function regarde(s,urgent){if(CADRE)try{parent.postMessage({geogame:'regarde',s,urgent:urgent?1:0},location.origin)}catch(e){}}
addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||typeof e.data!=='object')return;const g=e.data.geogame;if(g==='montre'||g==='cache'){visible=g==='montre';document.body.classList.toggle('cache',!visible);SONS.sourdine(!visible&&phase!=='ceremonie')}});

/* ---------- bravos, confettis, flashs ---------- */
const FORMES=['beveled-star','rose',''],TEINTES=['#ffd75e','#ff4d5e',''];
function envols(g,c,n){if(!visible||document.hidden)return;for(let i=0;i<n;i++)setTimeout(()=>{const z=$('envols');if(z.children.length>70)return;let e;
    if(g===2){e=el('span','',['Bravo !','Bravo !','Ouais !','Encore !'][Math.random()*4|0]);e.style.setProperty('--c',coul(c))}else{e=svg(FORMES[g]);e.style.fill=TEINTES[g]}
    e.style.left=(8+Math.random()*84)+'%';e.style.setProperty('--z',(6+Math.random()*5).toFixed(1));e.style.setProperty('--dx',(Math.random()*30-15).toFixed(1)+'vw');e.style.setProperty('--rz',(Math.random()*70-35|0)+'deg');e.style.setProperty('--dt',(2.6+Math.random()*1.6).toFixed(2)+'s');
    z.append(e);setTimeout(()=>e.remove(),4400)},i*170)}
const CF=[];function confettis(n){if(!visible)return;const c=$('confettis'),W=c.width,H=c.height;for(let i=0;i<n&&CF.length<520;i++)CF.push({x:Math.random()*W,y:-Math.random()*H*.5-10,vx:(Math.random()-.5)*W*.12,vy:H*(.18+Math.random()*.3),a:Math.random()*6,va:(Math.random()-.5)*9,w:(4+Math.random()*7)*W/1000,t:0,
  col:['#ffd75e','#fff1b8','#e0a93a','#fff8e6','#c8902c'][Math.random()*5|0],ph:Math.random()*6})}
function dessineConfettis(dt){const c=$('confettis');if(!CF.length){if(c.dataset.sale){c.getContext('2d').clearRect(0,0,c.width,c.height);delete c.dataset.sale}return}const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);c.dataset.sale=1;
  for(let i=CF.length-1;i>=0;i--){const p=CF[i];p.t+=dt;p.x+=(p.vx+Math.sin(p.t*3+p.ph)*c.width*.04)*dt;p.y+=p.vy*dt;p.a+=p.va*dt;if(p.y>c.height+20){CF.splice(i,1);continue}
    x.save();x.translate(p.x,p.y);x.rotate(p.a);x.scale(1,Math.cos(p.t*5+p.ph));x.fillStyle=p.col;x.fillRect(-p.w,-p.w*.5,p.w*2,p.w);x.restore()}}
function flashs(n){for(let i=0;i<n;i++)setTimeout(()=>{if(!visible)return;const f=el('i');f.style.left=(Math.random()*100)+'%';f.style.top=(15+Math.random()*75)+'%';$('flashs').append(f);SCENE.eclair(.2);setTimeout(()=>f.remove(),520)},Math.random()*3200)}

/* ---------- toucher l'écran : les commandes ----------
   « Lancer la cérémonie » et les flèches sont dans la barre commune de Geogame (lib/app.js), en haut à gauche ;
   dans la page « ensemble », qui n'a pas cette barre, ils viennent ici. */
let tT=0;const dit=(t,d=4.5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(dit.t);dit.t=setTimeout(()=>$('dit').hidden=true,d*1000)};
function reveille(s=6){document.body.classList.add('touche');document.body.classList.remove('calme');clearTimeout(tT);tT=setTimeout(()=>{if($('commandes').matches(':hover')&&matchMedia('(hover:hover)').matches)return reveille(2);document.body.classList.remove('touche');document.body.classList.add('calme')},s*1000)}
/* au doigt, un toucher montre les commandes et le suivant les range ; à la souris, elles se rangent seules */
$('mur').addEventListener('click',()=>{document.body.classList.contains('touche')&&matchMedia('(pointer:coarse)').matches?document.body.classList.remove('touche'):reveille()});
addEventListener('mousemove',e=>{if(e.movementX||e.movementY)reveille(4)});$('commandes').addEventListener('pointerdown',()=>reveille(8));addEventListener('pointerdown',()=>SONS.ouvre());
let dernierB='';function boutons(){if(!E)return;const s=suiteDe(),r=retourDe(),k=[s,r,E.ph,role,SONS.muet,E.cer&&E.cer.e==='ouverture'].join();if(k===dernierB)return;dernierB=k;
  $('bLance').hidden=!s||!CADRE;$('bLance').textContent=E.ph==='votes'?'Lancer la cérémonie':E.ph==='appel'?'Commencer tout de suite':'La suite ▶';$('bRetour').hidden=!r||!CADRE;$('bRetour').textContent=E.ph==='appel'?'Annuler':'◀ '+nomRetour();
  $('bSon').replaceChildren(svg(SONS.muet?'sound-off':'sound-on'));$('bSon').setAttribute('aria-pressed',String(!SONS.muet));$('bReglages').setAttribute('aria-label','Réglages')}
$('bLance').onclick=()=>ordre(suiteDe());$('bRetour').onclick=()=>{const o=retourDe();if(o)ordre(o)};
$('bSon').onclick=()=>{SONS.muet=!SONS.muet;ls('os_son',SONS.muet?'0':'1');dit(SONS.muet?'Cet écran ne fait plus de son.':'Le son de la cérémonie sort de cet écran.');dernierB='';boutons()};
$('bPlein').onclick=async()=>{try{if(document.fullscreenElement)return await document.exitFullscreen();await document.documentElement.requestFullscreen({navigationUI:'hide'});if(matchMedia('(pointer:coarse)').matches&&innerWidth<innerHeight&&Math.min(innerWidth,innerHeight)<600)await screen.orientation.lock('landscape')}catch(e){}};
addEventListener('keydown',e=>{if(e.target.closest('input,dialog'))return;if(e.key==='Escape'&&!document.getElementById('imsol'))ouvre()});

/* ---------- réglages ---------- */
function ouvre(){$('fiche').showModal();document.body.classList.remove('touche');$('fiche').firstElementChild.scrollTop=0;peintFiche()}
$('bReglages').onclick=ouvre;
for(const d of document.querySelectorAll('.feuille'))d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-ferme]'))d.close()});
function gardeReg(){ls('os_reg',JSON.stringify(M.REG))}
function peintFiche(){const chef=role==='chef';$('chef').hidden=!chef;$('copieT').hidden=role!=='copie';$('copieT').textContent='Cet écran recopie celui de code '+code+'. Les réglages se font sur l’autre écran ; les boutons du bas commandent quand même la cérémonie.';$('quitter').hidden=!suit;
  $('leCode').textContent=code;const r=PARAM.get('relais');qr($('qr2'),ICIURL()+(r?'?relais='+encodeURIComponent(r):'')+'#suit='+code+'&'+APPLIS.lien());if(!chef)return;
  const R=M.REG,S=M.S;for(const b of $('quand').children)b.setAttribute('aria-pressed',String(+b.dataset.v===(R.heure?1:0)));$('lHeure').hidden=!R.heure;if(document.activeElement!==$('heure'))$('heure').value=R.heure||'';
  $('lPause').hidden=!(window.SPOT&&SPOT.on);for(const g of document.querySelectorAll('.pastilles[data-k]'))for(const b of g.children)b.setAttribute('aria-pressed',String(+b.dataset.v===+R[g.dataset.k]));
  const ouv=S.cats.filter(c=>c.o).length;$('catT').textContent=pl(ouv,'catégorie ouverte','catégories ouvertes')+(S.cats.length>ouv?', '+(S.cats.length-ouv)+' encore sous scellés : elles s’ouvrent l’une après l’autre.':'.');
  $('cats').replaceChildren(...S.cats.map(c=>{const d=el('div','rang'),t=el('span','',c.ti),b=el('button','','Retirer');t.append(el('small','',(c.o?pl([...M.compte(c.k).values()].reduce((a,b)=>a+b,0),'voix','voix'):'Sous scellés')+(c.parN?' · proposée par '+c.parN:'')+' · '+c.de));d.append(t);
    if(!c.o){const o=el('button','','Ouvrir');o.onclick=()=>{c.o=Date.now();M.planifie();liste()};d.append(o)}b.onclick=()=>M.retireCat(c.k);d.append(b);return d}));
  $('gens').replaceChildren(...S.gens.map(g=>{const d=el('div','rang'),i=el('i'),t=el('span','',g.n),b=el('button','','Retirer');i.style.setProperty('--c',coul(g.c));if(g.m)t.append(el('small','','Sans téléphone'));b.onclick=()=>M.retireGens(g.id);d.append(i,t,b);return d}))}
$('quand').onclick=e=>{const b=e.target.closest('button');if(!b||!M)return;if(+b.dataset.v){const d=new Date(Date.now()+3600e3);M.REG.heure=M.REG.heure||String(d.getHours()).padStart(2,'0')+':'+String(Math.floor(d.getMinutes()/15)*15).padStart(2,'0')}else M.REG.heure='';gardeReg();M.planifie();peintFiche()};
$('heure').onchange=()=>{if(!M||!/^\d\d:\d\d$/.test($('heure').value))return;M.REG.heure=$('heure').value;gardeReg();M.planifie();peintFiche()};
for(const g of document.querySelectorAll('.pastilles[data-k]'))g.onclick=e=>{const b=e.target.closest('button');if(!b||!M)return;M.REG[g.dataset.k]=+b.dataset.v;gardeReg();etat(true);peintFiche()};
$('fGens').onsubmit=e=>{e.preventDefault();if(!M)return;const r=M.ajoute($('iGens').value);if(r.ok)$('iGens').value='';else dit(r.err==='double'?'Ce prénom est déjà dans la liste.':r.err==='plein'?'La liste est pleine.':'Écris un prénom.')};
let sur=0;$('neuve').onclick=()=>{if(now()-sur>5){sur=now();$('neuve').textContent='Touche encore pour confirmer';setTimeout(()=>$('neuve').textContent='Commencer une nouvelle édition',5000);return}sur=0;$('neuve').textContent='Commencer une nouvelle édition';M.nouvelle();musique(true);$('fiche').close();dit('Nouvelle édition : les urnes sont vides.')};
$('fSuit').onsubmit=e=>{e.preventDefault();const c=$('iSuit').value.toUpperCase().trim();if(CODE.test(c)&&c!==code)recopie(c);else dit('Le code fait quatre lettres.')};$('quitter').onclick=()=>{ss('os_suit',null);location.reload()};

/* ---------- l'horloge ---------- */
setInterval(()=>{const T=now();for(const[k,a]of attente)if(T>a.e){attente.delete(k);a.fin({err:'muet'})}else if(T-a.t>2.5){a.t=T;a.f()}
  if(role==='chef'){M.tick();etat();if(T-derL>9)liste()}
  else if(role==='copie'&&T-vuE>14&&!document.querySelector('#affiche .perdu')){const n=el('div','perdu');n.append(el('p','sur','Un instant'),el('h2','titre or petit',vuE?'L’autre écran ne répond plus':'On cherche l’autre écran…'),el('p','dit','Code '+code+'. Cet écran reprendra dès qu’il revient.'));if(!E||E.ph!=='ceremonie'){pose($('affiche'),n);diapo={cle:'perdu',fin:T+20,maj:null}}}
  if(E){tourne();if(E.ph==='ceremonie'||E.ph==='appel'){if(T-tRegarde>30){tRegarde=T;regarde(60,1)}}}
  if($('fil').textContent&&T-tFil>11)$('fil').style.opacity=0},250);
let tDessin=0,tAvant=0;
function boucle(ms){requestAnimationFrame(boucle);const t=ms/1000,vif=phase==='ceremonie'||phase==='appel'||CF.length;if(!visible||document.hidden||t-tDessin<(vif?.024:.048))return;const dt=Math.min(.1,t-tAvant||.03);tAvant=tDessin=t;
  if(!window.__fige)SCENE.dessine(t);dessineConfettis(dt);if(majCer&&phase==='ceremonie')majCer()}

/* ---------- en route ---------- */
SONS.muet=ls('os_son')==='0';mesure();SCENE.charge().catch(e=>console.warn(e));relie();requestAnimationFrame(boucle);
if(suit){const n=el('div','perdu');n.append(el('p','sur','Un instant'),el('h2','titre or petit','On cherche l’autre écran…'),el('p','dit','Code '+code));pose($('affiche'),n)}
document.body.classList.add('calme');
window.__ecran={get M(){return M},get E(){return E},get L(){return L},get role(){return role},get code(){return code},get adresse(){return adresse},get relaisOk(){return relaisOk},J,ordre,bravo,confettis,ouvre,SCENE,passe(){diapo.fin=0}};
}
