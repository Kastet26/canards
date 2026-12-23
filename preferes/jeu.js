/* Tu préfères ? : le déroulé.
   Personne à l'ordinateur, pas d'arbitre, et le jeu ne voit pas les joueurs : tout est minuté.
   Chaque manche : tous sur la ligne, on lit les deux choix, le sol s'ouvre pendant le compte à rebours, STOP, on se compte.
   La roue décide du sort du plus petit camp ; sa flèche montre aussi un côté, qui tranche les égalités.
   Textes : un panneau en haut, son rappel retourné en bas, les choix peints sur chaque plateau (à l'endroit et retournés). */
'use strict';
const REG={public:'famille',duree:12,choix:10,lect:1,fetes:0,deux:1,musique:1,bruit:1},CHOISI={};
try{Object.assign(CHOISI,JSON.parse(localStorage.getItem('preferes_reg')||'{}'))}catch(e){}
{const d=new Date();REG.fetes=d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=6)?1:0}Object.assign(REG,CHOISI);
/* image au mur ou sur une télé : tout le monde regarde dans le même sens (pas de textes retournés), les camps sont la gauche et la droite de la pièce */
const MUR=!!(window.ECRAN&&ECRAN.mur);if(MUR)REG.deux=0;
const LISTE_REG=[
  ['public','Public',[['famille','En famille'],['adultes','Entre adultes']]],
  ['duree','Durée de la partie',[[8,'Courte, 8 dilemmes'],[12,'Normale, 12'],[16,'Longue, 16']]],
  ['choix','Temps pour choisir son camp',[[7,'7 s'],[10,'10 s'],[15,'15 s']]],
  ['lect','Temps de lecture',[[1,'Normal'],[1.4,'Long'],[1.8,'Très long']]],
  ['fetes','Dilemmes de Noël et du Nouvel An',[[1,'Oui'],[0,'Non']]],
  ['deux','Textes en double, retournés pour ceux d\'en face',[[1,'Oui'],[0,'Non']]],
  ['musique','Musique du jeu',[[1,'Oui'],[0,'Non']]],
  ['bruit','Bruitages',[[1,'Oui'],[0,'Non']]]].filter(l=>!(MUR&&l[0]==='deux'));
const lecture=t=>clamp(3.5+String(t).split(/\s+/).length*.55,6,22)*REG.lect;
const G={ph:'fiche',t:0,fil:null,att:0,ch:null,roue:null,num:0,N:12,sec:''};
/* déroulé d'une partie selon sa durée : C classique, V pour de vrai, M choix mystère, R rafale, F final */
const PLANS={8:'CCVCMRCF',12:'CCVCMCRCVCMF',16:'CCVCMCRCVCMCRVCF'};
const SORTS={gage:{c:'#f29f05',ic:'performing-arts'},plaid:{c:'#12a56f',ic:'megaphone'},grace:{c:'#f4efe2',ic:'dove'},retour:{c:'#d93654',ic:'upside-down-face'},tous:{c:'#8a4fe0',ic:'people-hugging'}};
/* les huit parts de la roue, à partir de la droite et dans le sens des aiguilles : 0, 1, 6, 7 montrent le plateau de droite */
const SECT=['gage','plaid','gage','grace','plaid','gage','retour','tous'];
const ROUGE='#ff5a48';

/* ---------- tirages sans répétition, d'une partie à l'autre ---------- */
let VUS={};try{VUS=JSON.parse(localStorage.getItem('preferes_vus')||'{}')||{}}catch(e){}
const cleDe=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)};
const permis=e=>{const d=e[e.length-1];return!(d==='a'&&REG.public!=='adultes')&&!(d==='n'&&!REG.fetes)};
function pioche(cat,L){L=L.filter(e=>typeof e==='string'||permis(e));const id=e=>cleDe(typeof e==='string'?e:e[0]),v=VUS[cat]||(VUS[cat]=[]);let N=L.filter(e=>!v.includes(id(e)));if(!N.length){v.length=0;N=L}
  /* entre adultes, les dilemmes pour adultes sortent plus souvent */
  const A=cat==='c'&&REG.public==='adultes'?N.filter(e=>e[4]==='a'):[],e=A.length&&Math.random()<.6?un(A):un(N);v.push(id(e));try{localStorage.setItem('preferes_vus',JSON.stringify(VUS))}catch(_){}return e}
/* le premier choix à gauche : la phrase se lit dans l'ordre où elle a été écrite (« avoir un cou de girafe… ou des bras de pieuvre ») */
const paire=e=>[[e[0],e[1]],[e[2],e[3]]];

/* ---------- panneau du haut et rappel du bas ---------- */
function hud(o){const h=$('haut'),b=$('bas');G.hud=o;if(!o){h.classList.remove('vu');b.classList.remove('vu');secondes('');return}
  const c=o.c||COUL.creme;for(const e of[h,b])e.style.setProperty('--c',c);
  h.querySelector('small').textContent=o.s||'';h.querySelector('b').textContent=INSEC(o.b);h.querySelector('span').textContent=INSEC(o.t||'');h.classList.toggle('phrase',!!o.phrase);
  const ic=h.querySelector('.ic');ic.hidden=!o.ic;if(o.ic&&ic.dataset.n!==o.ic){ic.dataset.n=o.ic;ic.src='ico/'+o.ic+'.svg'}
  b.querySelector('b').textContent=INSEC(o.bas||o.b);secondes('');h.classList.add('vu');b.classList.toggle('vu',!!REG.deux);
  if(!window.__banc){h.classList.remove('pop');void h.offsetWidth;h.classList.add('pop')}}
function secondes(s){s=String(s);if(G.sec===s)return;G.sec=s;for(const e of document.querySelectorAll('.sec'))e.textContent=s}
function eclair(f=.45){const e=$('flash');e.style.transition='none';e.style.opacity=f;if(window.__banc){e.style.opacity=0;return}void e.offsetWidth;e.style.transition='opacity .7s';e.style.opacity=0}
const etq=x=>'Dilemme '+G.num+' sur '+G.N+(x?' · '+x:'');

/* ---------- cadran du médaillon ---------- */
const IMG={};
const pret=noms=>Promise.all(noms.map(n=>charge(n).then(i=>{IMG[n]=i})));
function face(mode,o={}){const x=MED.face.getContext('2d'),N=512,m=N/2;MED.mode=mode;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;
  const g=x.createRadialGradient(m,m,10,m,m,m);g.addColorStop(0,'#2d3a7a');g.addColorStop(1,COUL.nuit);x.fillStyle=g;x.fillRect(0,0,N,N);x.textAlign='center';x.textBaseline='middle';
  if(mode==='logo'){x.save();x.translate(m,m);for(let i=0;i<16;i++){x.rotate(TAU/16);x.fillStyle=i%2?'rgba(255,197,61,.13)':'rgba(255,255,255,.04)';x.beginPath();x.moveTo(0,0);x.arc(0,0,m,0,TAU/16);x.fill()}x.restore();
    x.font='400 370px Anton';x.fillStyle='rgba(0,0,0,.4)';x.fillText('?',m+9,m+30);x.fillStyle=COUL.or;x.fillText('?',m,m+20)}
  else if(mode==='compte'){const n=60,k=Math.ceil(o.f*n-.001),c=o.rouge?ROUGE:COUL.creme;x.save();x.translate(m,m);
    for(let i=0;i<n;i++){x.fillStyle=i<k?c:'rgba(255,255,255,.13)';x.beginPath();x.roundRect(-6,-m+12,12,i%5?32:46,6);x.fill();x.rotate(TAU/n)}x.restore();
    const t=String(o.n);x.font='400 '+(t.length>1?236:280)+'px Anton';x.fillStyle='rgba(0,0,0,.4)';x.fillText(t,m+7,m+26);x.fillStyle=c;x.fillText(t,m,m+18);
    if(t==='6'||t==='9')x.fillRect(m-58,m+150,116,15)}
  else if(mode==='roue'){const r=m-8;x.save();x.translate(m,m);
    SECT.forEach((s,k)=>{const a=k*TAU/8;x.beginPath();x.moveTo(0,0);x.arc(0,0,r,a,a+TAU/8);x.closePath();x.fillStyle=SORTS[s].c;x.fill();if(o.gagne!=null&&o.gagne!==k){x.fillStyle='rgba(12,16,40,.74)';x.fill()}});
    x.strokeStyle=COUL.creme;x.lineWidth=7;for(let k=0;k<8;k++){x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(k*TAU/8)*r,Math.sin(k*TAU/8)*r);x.stroke()}x.beginPath();x.arc(0,0,r,0,TAU);x.lineWidth=11;x.stroke();
    SECT.forEach((s,k)=>{const a=(k+.5)*TAU/8,i=IMG[SORTS[s].ic],d=m*.63,t=114;if(i){x.globalAlpha=o.gagne!=null&&o.gagne!==k?.3:1;x.drawImage(i,Math.cos(a)*d-t/2,Math.sin(a)*d-t/2,t,t)}});x.globalAlpha=1;
    x.beginPath();x.arc(0,0,60,0,TAU);x.fillStyle=COUL.nuit;x.fill();x.lineWidth=8;x.strokeStyle=COUL.or;x.stroke();x.restore()}
  MED.tex.needsUpdate=true}

/* ---------- chrono : les secondes sur les panneaux, la couronne de traits sur le médaillon ---------- */
function majChrono(){const c=G.ch;if(!c)return;const r=c.d-(G.t-c.t0);if(r<=0){G.ch=null;secondes('');return}
  const n=Math.ceil(r),cran=Math.ceil(r/c.d*60);
  if(n!==c.n){c.n=n;secondes(n);if(c.tic)SON.tic(n<=3);
    /* le sol s'ouvre un cran à chaque seconde */
    if(c.ouvre){anime(D,'gap',lerp(.18,V.gmax*.8,1-(n-1)/c.d),.32,'sort');D.choc=Math.max(D.choc,.16);if(n%2)eboule(6)}}
  if(cran!==c.cran){c.cran=cran;face('compte',{n,f:r/c.d,rouge:n<=3})}}
function*compte(d,o={}){if(MED.aig>0)anime(MED,'aig',0,.25);G.ch=Object.assign({t0:G.t,d,n:-1,cran:-1},o);yield d}
function majRoue(dt){const r=G.roue;if(!r)return;r.t+=dt;const u=clamp(r.t/r.d);MED.ang=lerp(r.de,r.vers,1-Math.pow(1-u,3.3));const c=Math.floor(MED.ang/(TAU/8));if(c!==r.cran){r.cran=c;SON.cran()}}

/* ---------- les temps d'une manche ---------- */
function*rappel(o={}){o=Object.assign({s:etq(),b:MUR?'Tous au milieu !':'Tous sur la ligne !',t:MUR?'Face à l\'écran, bien au centre de la pièce.':'Au milieu de l\'image, un pied de chaque côté.',bas:'Tous sur la ligne !'},o);hud(o);anime(D,'guide',1,.4);face('logo');MUSIQUE.joue('attente');yield Math.max(4.5,lecture(o.b+' '+o.t)*.85)}
function*pose(P,o){hud(Object.assign({s:etq(),b:'Tu préfères…',t:'Lis bien les deux côtés. On ne bouge pas encore !',bas:'Tu préfères…'},o));MUSIQUE.joue('attente');anime(D,'guide',.4,.5);
  const max=Math.min(taille(P[0][0]),taille(P[1][0]));for(const i of[0,1]){texte(i,P[i][0],Object.assign({max},P[i][2]));icone(i,P[i][1]);SON.pose();if(!i)yield 1.1}yield lecture(P[0][0]+' '+P[1][0])+1}
function*choix(o={}){anime(D,'guide',0,.3);hud(Object.assign({s:etq(),b:'Choisis ton camp !',t:MUR?'À gauche ou à droite de la pièce : plus personne au milieu !':'Le sol s\'ouvre : plus personne au milieu !',bas:'Choisis ton camp !',c:COUL.or},o));
  MUSIQUE.joue('choix');SON.craque();D.choc=.6;anime(D,'gap',.18,.25,'sort');eboule(16);poudre(22,.6);yield*compte(REG.choix,{tic:1,ouvre:1})}
function*stop(o={}){hud(Object.assign({b:'STOP !',t:'Plus personne ne bouge.',bas:'STOP !',c:ROUGE},o));MUSIQUE.joue(null);SON.stop();eclair();D.choc=1.3;anime(D,'gap',V.gmax,.35,'sort');eboule(70);face('logo');yield 2.8}
function*ferme(){hud(null);for(const i of[0,1]){texte(i,'');icone(i,'')}anime(MED,'aig',0,.3);anime(MED,'haut',0,.4);anime(D,'guide',0,.3);MUSIQUE.joue(null);anime(D,'gap',0,.75,'entre',.25,()=>{SON.boum();poudre(56);D.choc=.8});face('logo');yield 2}
function*agis(d,o){hud(o);MUSIQUE.joue('action');SON.go();yield 2.2;yield*compte(d)}

/* la roue : tourne, ralentit, s'arrête sur le sort prévu ; renvoie le côté montré par la flèche */
function*roue(sort){const k=un(SECT.map((s,i)=>s===sort?i:-1).filter(i=>i>=0)),phi=(k+.5)*TAU/8+rnd(.16,-.16),de=MED.ang%TAU;
  hud({s:'La roue du sort',b:'Pour le plus petit camp…',t:'Tous du même côté ? Alors c\'est pour tout le monde.',bas:'La roue tourne…',c:COUL.or});MUSIQUE.joue('suspens');
  face('roue');MED.ang=de;anime(MED,'aig',1,.45,'lin');anime(MED,'haut',1,.9,'doux');yield 1.1;
  G.roue={de,vers:de+TAU*4+((phi-de)%TAU+TAU)%TAU,t:0,d:5.4,cran:Math.floor(de/(TAU/8))};yield 5.6;G.roue=null;
  const cote=k<2||k>5?1:0;face('roue',{gagne:k});D.pl[cote].eclat=.55;anime(D.pl[cote],'eclat',0,1.6,'sort');MUSIQUE.joue(null);SON[sort]();yield 1.6;anime(MED,'haut',0,.9,'doux');yield .5;return cote}
function*gage(qui){const g=pioche('g',GAGES);hud({s:'Gage pour '+qui,b:g[0],phrase:1,ic:g[2],bas:g[1],c:SORTS.gage.c});MUSIQUE.joue('action');yield lecture(g[0])*.75;SON.go();yield*compte(12);
  hud({s:'Gage pour '+qui,b:'Bravo !',t:'On les applaudit bien fort.',bas:'Bravo !',c:SORTS.gage.c});MUSIQUE.joue(null);SON.applaudis(3);yield 3.4}
function*verdict(sort){
  if(sort==='grace'){hud({s:'La roue a parlé',b:'Graciés !',t:'Le plus petit camp s\'en sort sans rien… pour cette fois.',ic:'dove',bas:'Graciés !',c:SORTS.grace.c});yield 7*REG.lect;return}
  if(sort==='plaid'){const p=pioche('p',PLAIDOIRIES);hud({s:'Plaidoirie du plus petit camp',b:'Défendez votre choix '+p+' !',phrase:1,t:'Les autres : convaincus ? Changez de camp !',ic:'megaphone',bas:'Plaidoirie !',c:SORTS.plaid.c});
    MUSIQUE.joue('attente');yield lecture('Défendez votre choix '+p+' Les autres convaincus changez de camp')*.7;SON.go();yield*compte(20);
    hud({s:'Plaidoirie',b:'Verdict du public !',t:'Applaudissez les avocats… ou huez-les gentiment.',bas:'Verdict du public !',c:SORTS.plaid.c});MUSIQUE.joue(null);SON.applaudis(3.5);yield 5*REG.lect;return}
  let qui='le plus petit camp';
  if(sort==='retour'){hud({s:'Coup de théâtre',b:'Retournement !',t:'Cette fois, le gage est pour le plus GRAND camp.',ic:'upside-down-face',bas:'Retournement !',c:SORTS.retour.c});yield 6.5*REG.lect;qui='le plus grand camp'}
  if(sort==='tous'){hud({s:'Coup de théâtre',b:'Gage général !',t:'Petit camp, grand camp : tout le monde y passe.',ic:'people-hugging',bas:'Gage général !',c:SORTS.tous.c});yield 6.5*REG.lect;qui='tout le monde'}
  yield*gage(qui)}

/* ---------- les cinq sortes de manches ---------- */
function*classique(sort){const P=paire(pioche('c',DILEMMES));yield*rappel();yield*pose(P);yield*choix();yield*stop();
  hud({s:etq(),b:'Comptez-vous !',t:'Quel est le plus petit camp ? Égalité : la flèche de la roue choisira.',bas:'Comptez-vous !'});MUSIQUE.joue('suspens');yield 7*REG.lect;
  yield*roue(sort);yield*verdict(sort);yield*ferme()}
function*pourDeVrai(){const e=pioche('v',VRAIS),P=paire(e),s=etq('Pour de vrai');
  yield*rappel({s,t:'Attention : cette fois, ce que tu choisis, tu le fais !',c:COUL.or});yield*pose(P,{s,b:'Tu préfères… pour de vrai ?',t:'Ce que tu choisis, tu devras le faire juste après.',c:COUL.or});yield*choix({s});yield*stop();
  yield*agis(e[4]||12,{s:'Pour de vrai',b:'Maintenant, faites-le !',t:'Chaque camp fait ce qu\'il a choisi.',bas:'Faites-le !',c:COUL.or});
  hud({s:'Pour de vrai',b:'Bravo !',t:'On souffle : le sol se referme.',bas:'Bravo !',c:COUL.or});MUSIQUE.joue(null);SON.applaudis(2.6);yield 3.2;yield*ferme()}
function*mystere(){const e=pioche('m',MYSTERES),c=ent(2),s=etq('Choix mystère'),P=[];P[1-c]=[e[0],e[1]];P[c]=['Le choix mystère','wrapped-gift',{coul:COUL.or}];
  yield*rappel({s,t:'Attention : un côté sera caché… et ce que tu choisis, tu le fais !',c:COUL.or});yield*pose(P,{s,b:'Tu préfères… ou le mystère ?',t:'Ce que tu choisis, tu devras le faire, même sans savoir.',c:COUL.or});yield*choix({s});yield*stop();
  hud({s:'Choix mystère',b:'Le mystère, c\'était…',t:'Roulement de tambour.',bas:'Le mystère, c\'était…',c:COUL.or});SON.roulement(3);D.pl[c].ico.tremble=1;yield 3;
  D.pl[c].ico.tremble=0;texte(c,e[2]);icone(c,e[3]);SON.cymbale();eclair(.3);D.pl[c].eclat=.6;anime(D.pl[c],'eclat',0,1.5,'sort');hud({s:'Choix mystère',b:'Surprise !',t:'Lisez bien ce qui vient d\'apparaître.',bas:'Surprise !',c:COUL.or});yield lecture(e[2])*.8;
  yield*agis(12,{s:'Choix mystère',b:'Maintenant, faites-le !',t:'Chaque camp fait ce qu\'il a choisi.',bas:'Faites-le !',c:COUL.or});
  hud({s:'Choix mystère',b:'Bravo !',t:'On souffle : le sol se referme.',bas:'Bravo !',c:COUL.or});MUSIQUE.joue(null);SON.applaudis(2.6);yield 3.2;yield*ferme()}
function*rafale(){const n=5,L=[];while(L.length<n)L.push(pioche('r',RAFALES));
  yield*rappel({s:etq('La rafale'),b:'La rafale !',t:n+' dilemmes, 5 secondes chacun. Pas de gage : il faut courir !',bas:'La rafale !',c:COUL.or});
  anime(D,'guide',0,.3);MUSIQUE.joue('choix');SON.craque();D.choc=.6;anime(D,'gap',V.gmax*.62,.5,'sort');eboule(30);
  for(let i=0;i<n;i++){const P=paire(L[i]);for(const k of[0,1]){texte(k,P[k][0],{max:PX*1.25});icone(k,P[k][1])}SON.pose();
    hud({s:'La rafale · '+(i+1)+' sur '+n,b:'Vite, choisis !',t:'Personne au milieu.',bas:'Vite, choisis !',c:COUL.or});yield*compte(5,{tic:1});SON.ding();for(const p of D.pl){p.eclat=.3;anime(p,'eclat',0,.5,'sort')}D.choc=.4}
  hud({s:'La rafale',b:'Ouf ! On souffle.',t:'Bien couru. Le sol se referme.',bas:'Ouf !',c:COUL.or});MUSIQUE.joue(null);SON.applaudis(2.4);yield 3.4;yield*ferme()}
function*finale(){const P=paire(pioche('c',DILEMMES)),s='Dilemme final',c=COUL.or;
  yield*rappel({s,b:'Cette fois, le petit camp gagne !',t:(MUR?'Tous au milieu.':'Tous sur la ligne.')+' Devine où il y aura le moins de monde…',bas:'Le petit camp gagne !',c});yield*pose(P,{s,c});yield*choix({s});yield*stop();
  hud({s,b:'Comptez-vous !',t:'Le plus petit camp gagne. Égalité ? Tout le monde gagne.',bas:'Comptez-vous !',c});MUSIQUE.joue('suspens');yield 7*REG.lect;
  hud({s,b:'Haie d\'honneur !',t:'Le grand camp forme une haie, le petit camp passe dessous en saluant.',ic:'trophy',bas:'Haie d\'honneur !',c});MUSIQUE.joue('fete');SON.fanfare();confettis(200);yield 2.5;yield*compte(15);yield*ferme()}

/* ---------- une partie entière, puis la suivante ---------- */
function*intro(suite){face('logo');MUSIQUE.joue('attente');const c=COUL.or,s='Tu préfères ?';
  if(suite){hud({s,b:'Nouvelle partie !',t:'Mêmes règles, nouveaux dilemmes.',c});yield 5.5;return}
  const P=paire(DILEMMES[0]);hud({s,b:'Deux choix, deux camps.',t:MUR?'Quand l\'image s\'ouvre, file du côté de ton choix : à gauche ou à droite de la pièce.':'Quand le sol s\'ouvre, choisis ton côté.',c});yield 1.5;for(const i of[0,1]){texte(i,P[i][0]);icone(i,P[i][1])}yield 2;anime(D,'gap',V.gmax*.7,2.2,'doux');yield lecture('Deux choix deux camps quand le sol ouvre choisis ton côté'+(MUR?' à gauche ou à droite de la pièce':''))*.8;
  hud({s,b:'À STOP, on se compte.',t:'Le plus petit camp s\'explique… ou reçoit un gage : la roue décide.',c});face('roue');anime(MED,'aig',1,.4);anime(MED,'haut',1,.9,'doux');G.roue={de:0,vers:TAU*2.3,t:0,d:6,cran:0};yield lecture('À STOP on se compte le plus petit camp explique ou reçoit un gage la roue décide');G.roue=null;anime(MED,'haut',0,.9,'doux');
  hud({s,b:'Pas d\'arbitre, pas de triche.',t:'Égalité ? La flèche de la roue montre un camp. Tous du même côté ? C\'est pour tout le monde.',c});yield lecture('Pas arbitre pas de triche égalité la flèche de la roue montre un camp tous du même côté est pour tout le monde');
  yield*ferme()}
function*partie(suite){G.N=REG.duree;const plan=window.__plan||PLANS[G.N]||PLANS[12],nc=plan.split('C').length-1,sp=melange(['retour','tous','grace']);
  const reste=nc<=4?['gage','plaid',sp[0]]:nc<=6?['gage','plaid',sp[0],sp[1],un(['gage','plaid'])]:['gage','plaid','gage','plaid',...sp],sorts=window.__sorts||[un(['gage','plaid']),...melange(reste)];let k=0;
  G.num=0;yield*intro(suite);
  for(let i=0;i<plan.length;i++){G.num=i+1;const m=plan[i];if(m==='C')yield*classique(sorts[k++%sorts.length]);else if(m==='V')yield*pourDeVrai();else if(m==='M')yield*mystere();else if(m==='R')yield*rafale();else yield*finale()}
  hud({s:'Fin de la partie',b:'Merci d\'avoir tranché !',t:G.N+' dilemmes, zéro arbitre. Une nouvelle partie démarre toute seule.',ic:'party-popper',bas:'Fin de la partie',c:COUL.or});MUSIQUE.joue('fete');confettis(240);SON.applaudis(4);yield 9;confettis(160);yield 9;hud(null);MUSIQUE.joue(null);yield 2}
/* derrière la fiche : le sol s'ouvre et se referme sur quelques dilemmes, sans texte de jeu */
function*demo(){const L=melange(DILEMMES.filter(e=>!e[4]).slice(0,40));let i=0;for(;;){const P=paire(L[i++%L.length]);for(const k of[0,1]){texte(k,P[k][0]);icone(k,P[k][1])}face('logo');yield 2.2;anime(D,'gap',V.gmax*.78,3,'doux');yield 7;for(const k of[0,1]){texte(k,'');icone(k,'')}anime(D,'gap',0,1.3,'doux');yield 2.4}}

/* ---------- horloge du jeu et boucle d'image ---------- */
function avance(dt){G.t+=dt;if(G.fil){G.att-=dt;let n=0;while(G.att<=0&&G.fil&&n++<40){const r=G.fil.next();if(r.done){G.fil=G.ph==='jeu'?partie(1):demo();continue}G.att+=r.value||0}}
  majChrono();majRoue(dt);majDecor(dt);MUSIQUE.maj()}
let vrai=0,lent=0,nb=0;
function image(ms){requestAnimationFrame(image);const t=ms/1000,dr=clamp(t-vrai,0,.25);vrai=t;if(!R||window.__banc||G.ph==='fiche')return;
  lent+=dr;if(++nb>=90){if(lent/nb>.024&&ppx>.55){ppx*=.85;cadre()}lent=nb=0}
  avance(Math.min(.05,dr));rend()}

/* ---------- fiche, lancement, retour ---------- */
function remise(){hud(null);G.ch=null;G.roue=null;G.att=0;D.anims=[];D.gap=0;D.guide=0;D.choc=0;MED.aig=0;MED.ang=0;MED.haut=0;for(const P of D.pl){P.eclat=0;Object.assign(P.txt,{txt:'',a:0,cible:0,suiv:null});Object.assign(P.ico,{nom:'',a:0,cible:0,suiv:null,tremble:0})}
  for(const S of[D.roche,D.fumee,D.conf])for(const p of S.P)if(p.on){p.on=0;S.im.setMatrixAt(p.i,new T.Matrix4().makeScale(0,0,0));S.im.instanceMatrix.needsUpdate=true}face('logo')}
function lance(){if(!R)return;audio();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}document.body.className='jeu';G.ph='jeu';remise();G.fil=partie(0);calme()}
function arret(){if(G.ph!=='jeu')return;document.body.className='fiche';G.ph='demo';MUSIQUE.joue(null);remise();G.fil=demo()}
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(document.body.classList.contains('jeu'))document.body.classList.add('calme')},3000)}
function reglages(){$('fRegl').innerHTML=LISTE_REG.map(([k,t,C])=>'<div class="ligne"><span>'+t+'</span><div class="choix" data-k="'+k+'">'+C.map((c,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(REG[k]===c[0])+'">'+c[1]+'</button>').join('')+'</div></div>').join('');
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;REG[k]=CHOISI[k]=LISTE_REG.find(l=>l[0]===k)[2][+b.dataset.i][0];try{localStorage.setItem('preferes_reg',JSON.stringify(CHOISI))}catch(_){}
    for(const c of b.parentNode.children)c.setAttribute('aria-pressed',String(c===b));if(k==='deux'&&R){V.deux=REG.deux;cadre()}}}
function demarre(){reglages();const go=$('go'),polices=Promise.race([Promise.all(['400 40px Anton','700 40px "Barlow Condensed"','600 40px "Barlow Condensed"'].map(f=>document.fonts.load(f,'Tu préfères ?'))),new Promise(r=>setTimeout(r,3000))]);
  polices.then(()=>new Promise(r=>setTimeout(r,60))).then(()=>{V.deux=REG.deux;if(!monte()){$('panne').hidden=false;go.textContent='3D indisponible';return}
    face('logo');pret(Object.values(SORTS).map(s=>s.ic)).then(()=>{if(MED.mode==='roue')face('roue')});G.ph='demo';G.fil=demo();avance(.01);rend();go.disabled=false;go.textContent='Plein écran et son'});
  go.onclick=lance;$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});addEventListener('mousemove',calme);addEventListener('resize',()=>{if(R)cadre()});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});requestAnimationFrame(image)}
demarre();
