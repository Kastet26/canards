/* La vie de la bestiole : ses trois jauges, ses envies, ses bouderies, ses bêtises, ce qu'elle gagne. Aucun dessin ici.
   L'écran (ecran.js) lui passe ce que font les invités et lit VIE.vue() pour l'afficher et le dire aux téléphones.
   Tout avance sur une minuterie (pas sur l'image) : la bestiole vit même quand la tablette montre autre chose.

   RÉGLAGES (à retoucher ici) */
const REGL={
  BAISSE:{ventre:2.3,fete:2.8,coeur:2.0},          /* points perdus par minute (jauges de 0 à 100) */
  CARACTERE:{facile:.6,normal:1,capricieuse:1.6},  /* multiplie la baisse */
  DEMANDE:38,BOUDE:12,                             /* sous ces seuils : elle réclame, puis elle boude ou pleure */
  REPAS:{bon:15,adore:26,beurk:-4,piment:6},       /* ce qu'un mets fait au ventre */
  CALIN:1.15,DANSE:.75,GUILI:.45,                  /* gain par caresse, par pas de danse, par chatouille */
  VOEU_TOUS:[170,290],VOEU_DUREE:80,               /* une envie toutes les 3 à 5 minutes, 80 secondes pour l'exaucer */
  PALIERS:[2,5,9,14,20],                           /* vœux exaucés pour gagner chaque accessoire */
  BETISE_APRES:150,BETISE_PAUSE:480,BETISE_DUREE:75,/* secondes de bouderie avant une bêtise, repos entre deux, durée maximale */
  SOMMEIL:600,                                     /* sans aucun téléphone pendant 10 minutes : elle s'endort et rien ne baisse */
  GARDE:14*3600e3};                                /* la soirée est gardée 14 heures sur cet appareil */
const METS={clementine:['Clémentine','🍊','une clémentine'],chocolat:['Chocolat','🍫','du chocolat'],fromage:['Fromage','🧀','du fromage'],carotte:['Carotte','🥕','une carotte'],fraise:['Fraise','🍓','une fraise'],
  biscuit:['Biscuit','🍪','un biscuit'],popcorn:['Pop-corn','🍿','du pop-corn'],sucette:['Sucette','🍭','une sucette'],cornichon:['Cornichon','🥒','un cornichon'],piment:['Piment','🌶️','un piment']};
const CADEAUX=[['noeud','un nœud papillon'],['chapeau','un chapeau de fête'],['guirlande','une guirlande lumineuse'],['lunettes','des lunettes dorées'],['couronne','une couronne']];
const BETISES={gribouille:{remede:'c',faut:16,titre:'a gribouillé sur la vitre !',quoi:'Frottez vos téléphones pour tout effacer'},
  noir:{remede:'d',faut:14,titre:'a éteint la lumière !',quoi:'Secouez vos téléphones pour rallumer'},
  envers:{remede:'t',faut:24,titre:'a tout mis à l’envers !',quoi:'Chatouillez-la pour remettre l’image à l’endroit'}};
const NOMS=['Pompon','Biscotte','Moufle','Praline','Guimauve','Truffe','Noisette','Flocon'];

const VIE=(()=>{
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),alea=(a,b)=>a+Math.random()*(b-a),pioche=L=>L[Math.random()*L.length|0];
let decal=0;const now=()=>Date.now()+decal;
let E=null,R={nom:'',caractere:'normal',pelage:'roux',son:1},sur=()=>{},J=new Map(),file=[],occupe=0,derTick=now();
try{Object.assign(R,JSON.parse(ls('be_regl')||'{}'))}catch(e){}
if(!R.nom){R.nom=pioche(NOMS);ls('be_regl',JSON.stringify(R))}   /* gardé tout de suite : sinon elle change de nom à chaque rechargement de l'écran */

function neuve(){const k=Object.keys(METS).filter(m=>m!=='piment').sort(()=>Math.random()-.5);
  return{t0:now(),j:{ventre:72,fete:66,coeur:70},xp:0,niv:0,adore:k.slice(0,2),beurk:k.slice(2,3),connus:{},voeu:null,voeuA:now()+70e3,nv:0,betise:null,betiseA:0,basDepuis:0,
    amis:{},jl:[],vu:0,stats:{repas:0,calins:0,danses:0,voeux:0,rates:0,betises:0}}}
function charge(){let e=null;try{e=JSON.parse(ls('be_etat')||'null')}catch(x){}
  if(e&&e.j&&now()-(e.sauve||0)<REGL.GARDE){E=e;E.voeu=null;E.betise=null;E.voeuA=now()+40e3}else E=neuve();garde()}
let derGarde=0,actif=false;function garde(force){if(!actif||(!force&&now()-derGarde<5000))return;derGarde=now();E.sauve=now();ls('be_etat',JSON.stringify(E))}
const regle=(k,v)=>{R[k]=v;ls('be_regl',JSON.stringify(R));sur('regl',{k,v})};

/* ---------- les invités ---------- */
function invite(id,n,c){let p=J.get(id);if(!p){if(J.size>=140)return null;p={id,n:'',c:0,vu:0,dC:0,dD:0,dT:0,dM:0,pas:[]};J.set(id,p);if(n)sur('arrive',p)}
  p.vu=now();if(n)p.n=n;p.c=c|0;E.vu=now();return p}
const presents=()=>[...J.values()].filter(p=>p.n&&now()-p.vu<15e3);
const actifs=(k,ms)=>[...J.values()].filter(p=>now()-p[k]<ms).length;
function ami(p,pts){if(!p||!p.n)return;const a=E.amis[p.id]||(E.amis[p.id]={n:p.n,c:p.c,pts:0});a.n=p.n;a.c=p.c;a.pts+=pts}
const chouchou=()=>{let m=null;for(const id in E.amis){const a=E.amis[id];if(a.pts>=6&&(!m||a.pts>m.pts))m=a}return m};
function note(txt,c){E.jl.push({t:now(),txt,c:c??-1});if(E.jl.length>5)E.jl.shift();sur('journal',E.jl[E.jl.length-1])}

/* ---------- humeur ---------- */
function humeur(){if(E.betise)return'malice';if(dort())return'dort';const j=E.j,m=Math.min(j.ventre,j.fete,j.coeur);
  if(m<=REGL.BOUDE)return j.coeur===m?'pleure':'boude';
  if(m<=REGL.DEMANDE)return j.ventre===m?'faim':j.fete===m?'ennui':'seule';
  return(j.ventre+j.fete+j.coeur)/3>=72?'joie':'content'}
const dort=()=>now()-(E.vu||E.t0)>REGL.SOMMEIL*1000&&!presents().length;
const PHRASES={joie:['est aux anges','rayonne de bonheur','adore cette soirée'],content:['va bien','vous regarde faire la fête','profite de la soirée'],faim:['a faim !','a le ventre qui gargouille','rêve d’un petit quelque chose à grignoter'],
  ennui:['s’ennuie… faites danser tout ça !','trouve la soirée un peu molle','a des fourmis dans les pattes'],seule:['réclame des câlins','se sent un peu seule','voudrait qu’on s’occupe d’elle'],
  boude:['boude : personne ne s’occupe d’elle','vous tourne le dos','fait la tête'],pleure:['pleure… vite, un câlin !','a un gros chagrin','a le cœur gros'],dort:['fait un petit somme','dort… scanne le code pour la réveiller'],malice:['fait des siennes']};
let phrase={h:'',i:0,t:0};
function dit(h){if(phrase.h!==h||now()-phrase.t>45e3){phrase={h,i:Math.random()*PHRASES[h].length|0,t:now()}}return PHRASES[h][phrase.i]}

/* ---------- ce que font les invités ---------- */
function gain(k,x){E.j[k]=clamp(E.j[k]+x,0,100)}
/* un mets : la réponse dit ce qu'elle en a pensé. Elle mange une bouchée à la fois, les autres attendent leur tour. */
function repas(p,met){if(!Object.hasOwn(METS,met))return{err:'quoi'};if(E.betise)return{err:'betise'};if(dort())reveil(p);
  if(now()-p.dM<3500)return{err:'vite'};if(file.length>=5)return{err:'file'};p.dM=now();
  const v=E.voeu,voulu=v&&((v.k==='met'&&v.met===met)||(v.k==='neuf'&&!E.connus[met]));
  let gout=met==='piment'?'piment':E.adore.includes(met)?'adore':E.beurk.includes(met)?'beurk':'bon';
  if(!voulu&&E.j.ventre>=96&&gout!=='beurk')gout='plein';
  file.push({p,met,gout,voulu});sers();return{ok:1,gout,rang:file.length}}
function sers(){if(now()<occupe||!file.length)return;const{p,met,gout,voulu}=file.shift(),N=METS[met][2];occupe=now()+(gout==='piment'?6500:gout==='plein'?3200:5200);
  sur('mange',{met,gout,n:p.n,c:p.c});
  setTimeout(()=>{if(gout==='plein'){note(p.n+' lui tend '+N+' : plus faim !',p.c);return}
    E.stats.repas++;if(gout!=='piment')E.connus[met]=gout;gain('ventre',REGL.REPAS[gout]);
    if(gout==='adore'){gain('coeur',6);ami(p,3);note(p.n+' lui donne '+N+' : son plat préféré !',p.c)}
    else if(gout==='beurk'){gain('coeur',-3);ami(p,1);note(p.n+' lui donne '+N+' : beurk !',p.c)}
    else if(gout==='piment'){gain('fete',12);ami(p,2);note(p.n+' lui donne un piment : au feu !',p.c)}
    else{ami(p,2);note(p.n+' lui donne '+N,p.c)}
    if(voulu)exauce(p)},gout==='plein'?1200:2600)}
function calin(p,x){if(dort())reveil(p);p.dC=now();E.stats.calins++;gain('coeur',REGL.CALIN);ami(p,.2);sur('calin',{x:clamp(+x||0,-1,1),c:p.c});
  if(E.betise&&BETISES[E.betise.k].remede==='c')remede(p);
  const v=E.voeu;if(!v)return;if(v.k==='calinde'&&v.cible===p.id){v.fait=(v.fait||0)+1;if(v.fait>=4)exauce(p)}
  else if(v.k==='calins'&&actifs('dC',1500)>=v.n){v.fait=(v.fait||0)+1;if(v.fait>=5)exauce(p)}}
function danse(p){if(dort())reveil(p);const t=now();if(p.dD&&t-p.dD>230&&t-p.dD<1100){p.pas.push(t-p.dD);if(p.pas.length>6)p.pas.shift()}p.dD=t;E.stats.danses++;
  const n=actifs('dD',1700);gain('fete',REGL.DANSE);ami(p,.1);
  const tous=[...J.values()].filter(q=>t-q.dD<1700).flatMap(q=>q.pas).sort((a,b)=>a-b),med=tous[tous.length>>1];
  sur('danse',{n,bpm:med?clamp(60000/med,80,170):0});
  if(E.betise&&BETISES[E.betise.k].remede==='d')remede(p);
  const v=E.voeu;if(v&&v.k==='danse'&&n>=v.n){v.fait=(v.fait||0)+1;if(v.fait>=8*v.n)exauce(p)}}
function guili(p,n){if(dort())reveil(p);n=clamp(n|0,1,6);p.dT=now();gain('fete',REGL.GUILI*n);gain('coeur',.2*n);ami(p,.1*n);sur('guili',{n,c:p.c});
  if(E.betise&&BETISES[E.betise.k].remede==='t')remede(p,n);
  const v=E.voeu;if(v&&v.k==='guilis'){v.fait=(v.fait||0)+n;if(v.fait>=v.n)exauce(p)}}
/* le juke-box de la même tablette passe à la chanson suivante : elle se trémousse */
function chanson(){if(E.betise||dort())return false;const h=humeur();if(h==='boude'||h==='pleure')return false;gain('fete',3);note('Nouvelle chanson : '+R.nom+' se trémousse');return true}
function reveil(p){E.vu=now();sur('reveil',{n:p&&p.n})}

/* ---------- les envies ---------- */
function nouvelleEnvie(){const P=presents(),inconnus=Object.keys(METS).filter(m=>m!=='piment'&&!E.connus[m]),L=['met','met','guilis'];
  if(P.length)L.push('calinde','danse');if(P.length>=2)L.push('calins','danse');if(inconnus.length>2)L.push('neuf');
  let k=pioche(L);if(k===E.derK&&Math.random()<.7)k=pioche(L);if(E.nv===0)k='met';   /* la première envie de la soirée est la plus simple */
  E.derK=k;E.nv++;
  const v={k,id:E.nv,fin:now()+REGL.VOEU_DUREE*1000,dur:REGL.VOEU_DUREE};
  if(k==='met'){v.met=pioche(Object.keys(METS).filter(m=>m!=='piment'&&!E.beurk.includes(m)));v.txt='a envie de… '+METS[v.met][2]+' !';v.aide='Onglet « Nourrir »'}
  else if(k==='neuf'){v.txt='veut goûter quelque chose de nouveau';v.aide='Un mets jamais essayé ce soir'}
  else if(k==='calinde'){const p=pioche(P);v.cible=p.id;v.c=p.c;v.txt='réclame un câlin de '+p.n+' !';v.aide=p.n+', à toi : onglet « Câliner »'}
  else if(k==='calins'){v.n=Math.min(P.length,P.length>=5?3:2);v.txt='veut '+v.n+' câlins en même temps';v.aide='À '+v.n+', caressez-la ensemble'}
  else if(k==='danse'){v.n=clamp(Math.ceil(P.length*.5),1,4);v.txt=v.n>1?'veut danser avec '+v.n+' d’entre vous !':'veut danser !';v.aide=v.n>1?'À '+v.n+', secouez vos téléphones ensemble':'Onglet « Danser », et secoue'}
  else{v.n=30;v.txt='veut des chatouilles !';v.aide='Onglet « Câliner » : tapotez-la'}
  E.voeu=v;sur('voeu',v)}
function exauce(p){const v=E.voeu;if(!v)return;E.voeu=null;E.voeuA=now()+alea(...REGL.VOEU_TOUS)*1000;E.xp++;E.stats.voeux++;for(const k in E.j)gain(k,9);ami(p,5);
  note('Vœu exaucé'+(p&&p.n?' grâce à '+p.n:'')+' !',p?p.c:-1);
  const niv=REGL.PALIERS.filter(x=>E.xp>=x).length;let cadeau=null;if(niv>E.niv){E.niv=niv;cadeau=CADEAUX[niv-1]}
  sur('exauce',{n:p&&p.n,c:p?p.c:-1,cadeau});garde(true)}
function rate(){const v=E.voeu;E.voeu=null;E.voeuA=now()+alea(...REGL.VOEU_TOUS)*1000*.8;E.stats.rates++;gain(v.k==='met'||v.k==='neuf'?'ventre':v.k==='danse'||v.k==='guilis'?'fete':'coeur',-9);sur('rate',v)}

/* ---------- les bêtises ---------- */
function betise(k){k=k||pioche(Object.keys(BETISES).filter(x=>x!==E.derB));E.derB=k;E.betise={k,fait:0,fin:now()+REGL.BETISE_DUREE*1000};E.betiseA=now()+REGL.BETISE_PAUSE*1000;E.stats.betises++;
  if(E.voeu){E.voeu=null;E.voeuA=now()+90e3}note(R.nom+' '+BETISES[k].titre);sur('betise',{k})}
function remede(p,n=1){const b=E.betise;b.fait+=n;if(b.fait>=BETISES[b.k].faut)finBetise(p)}
function finBetise(p){const b=E.betise;if(!b)return;E.betise=null;E.basDepuis=0;for(const k in E.j)E.j[k]=Math.max(E.j[k],p?46:30);if(p)note('Ouf ! Tout est réparé.',p.c);sur('finbetise',{k:b.k,gagne:!!p})}

/* ---------- le temps qui passe ---------- */
function tic(){const t=now(),dt=Math.min(5,(t-derTick)/1000);derTick=t;if(!actif||!E||dt<=0)return;
  sers();
  if(!dort()&&!E.betise){const c=REGL.CARACTERE[R.caractere]||1;for(const k in E.j)gain(k,-REGL.BAISSE[k]*c*dt/60)}
  const h=humeur();
  /* une envie, quand il y a du monde et qu'elle ne boude pas */
  if(E.voeu){if(t>E.voeu.fin)rate()}
  else if(t>E.voeuA&&!E.betise&&h!=='dort'&&h!=='boude'&&h!=='pleure'){if(presents().length||t-E.vu<120e3)nouvelleEnvie();else E.voeuA=t+20e3}
  /* trop longtemps délaissée : une bêtise */
  if(h==='boude'||h==='pleure'){if(!E.basDepuis)E.basDepuis=t;else if(t-E.basDepuis>REGL.BETISE_APRES*1000&&t>E.betiseA&&(presents().length||t-E.vu<300e3))betise()}else if(h!=='malice')E.basDepuis=0;
  if(E.betise&&t>E.betise.fin)finBetise(null);
  garde()}

function vue(){const h=humeur(),v=E.voeu,b=E.betise,ch=chouchou(),suiv=CADEAUX[E.niv];
  return{nom:R.nom,pel:R.pelage,h,dit:dit(h),j:[Math.round(E.j.ventre),Math.round(E.j.fete),Math.round(E.j.coeur)],xp:E.xp,niv:E.niv,
    acc:CADEAUX.slice(0,E.niv).map(c=>c[0]),suiv:suiv?[suiv[1],REGL.PALIERS[E.niv]-E.xp]:null,
    voeu:v?{k:v.k,i:v.id,txt:v.txt,aide:v.aide,met:v.met||'',cible:v.cible||'',n:v.n||0,r:Math.max(0,Math.round((v.fin-now())/1000)),d:v.dur,
      p:v.k==='danse'?(v.fait||0)/(8*v.n):v.k==='guilis'?(v.fait||0)/v.n:v.k==='calinde'?(v.fait||0)/4:v.k==='calins'?(v.fait||0)/5:0}:null,
    bet:b?{k:b.k,p:clamp(b.fait/BETISES[b.k].faut,0,1),titre:BETISES[b.k].titre,quoi:BETISES[b.k].quoi,r:BETISES[b.k].remede}:null,
    con:E.connus,pr:presents().length,ch:ch?[ch.n,ch.c]:null,nd:actifs('dD',1700)}}

charge();setInterval(tic,500);
return{get E(){return E},R,METS,CADEAUX,BETISES,regle,
  /* seul l'écran maître fait vivre la bestiole : il relit ce qu'un autre a pu garder entre-temps */
  surEvenement(f){sur=f;if(!actif){charge();actif=true;derTick=now()}},invite,presents,repas,calin,danse,guili,vue,humeur,betise,finBetise,nouvelleEnvie,chanson,tic,
  neuve(){E=neuve();J.forEach(p=>{p.dM=0});file=[];garde(true);sur('neuve',{})},
  /* pour les essais : avancer le temps de s secondes d'un coup */
  saute(s){for(let i=0;i<s;i+=2){decal+=2000;tic()}},now};
})();
