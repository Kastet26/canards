/* Le pilote automatique de la soirée : les fiches des jeux et la composition du programme.
   Chargé par les écrans (index.html, avant pilote.js) et par la télécommande (m.html, avant pilote-tele.js). Rien ici ne touche à la page :
   ce fichier se lit aussi dans Node (ensemble/outils/tprog.mjs).

   L'hôte règle la soirée sur sa télécommande (heures, invités, ambiance, rendez-vous fixes). PILOTE_PROG.compose() en tire un programme :
     {v, deb, fin, R : les réglages, S : les créneaux dans l'ordre, avis : ce que l'hôte doit savoir}
   Un créneau : {id, k, t : début (ms), d : durée prévue (min), e : 'prevu' | 'annonce' | 'encours' | 'fait' | 'saute', …}
     k = 'arrivee'   les invités arrivent : aucun jeu
         'jeu'       h : l'adresse du jeu dans le catalogue de l'accueil, l : 'tele' ou 'sol', vo : 1 si les invités votent avant
         'repas'     aucun jeu
         'bascule'   vers : 'sol' ou 'tele'. Le portable n'envoie qu'une image à la fois : l'hôte le rebranche, et cela prend quelques minutes.
                     Les jeux au sol tiennent donc en UN SEUL bloc, entre deux bascules placées pendant le repas ou une pause.
         'minuit'    le compte à rebours du Nouvel An (soiree/?jeu=minuit), de 23h52 à 0h10
         'oscars'    la cérémonie (oscars/), avec son propre appel de deux minutes
         'fin'       le pilote s'arrête
   Les rendez-vous fixes (repas, minuit, cérémonie) ne bougent pas. PILOTE_PROG.recale() décale ou allège les jeux autour d'eux quand la soirée
   prend du retard : un jeu trop long pour ce qui reste est remplacé par un plus court, sinon passé.

   POUR AJOUTER UN JEU AU PILOTE : une ligne dans FICHES, sous la même adresse que sa carte de l'accueil (menu.html). Sans fiche, un jeu n'est
   jamais choisi par le pilote (il reste lançable à la main depuis la télécommande). */
(racine=>{
const MIN=60e3,JOUR=24*3600e3;
/* adresse : [lieu, durée (min), joueurs au moins, énergie 1 à 3, genre, drapeaux]
   lieu      tele (jeux à téléphones et jeux « au mur »), sol (on se tient sur l'image), deux (l'un ou l'autre)
   drapeaux  o : bon pour ouvrir la soirée      g : grand jeu (20 minutes et plus)       t : passe bien tard, après minuit
             d : sans fin, le pilote l'arrête au bout de sa durée                         s : Spotify doit être relié sur l'écran du jeu
             x : jamais choisi tout seul (l'hôte peut le prendre avec « Autre jeu »)
   Les durées sont des estimations : le pilote attend la vraie fin de la partie, puis recale la suite. */
const FICHES={
  './':['tele',5,2,3,'course','o'],'ballons/':['tele',5,2,2,'course','o'],'dragon/':['tele',5,2,1,'adresse','o'],'voitures/':['tele',5,2,3,'course','o'],'soleil/':['tele',6,2,3,'course','o'],
  'serveur/':['tele',6,2,2,'adresse',''],'dj/':['tele',7,3,3,'rythme','t'],'rythmes/':['tele',9,2,2,'voix','t'],'karaoke/':['tele',25,2,3,'voix','tdx'],
  'tombeau/':['tele',20,2,1,'enquete','g'],'bombe/':['tele',8,3,2,'coop',''],'imposteur/':['tele',12,4,2,'bluff',''],'manoir/':['tele',25,4,1,'enquete','g'],'bille/':['tele',7,2,2,'coop',''],
  'vaisseau/':['tele',8,3,3,'coop',''],'chateaux/':['tele',12,2,2,'duel',''],'braquage/':['tele',12,3,2,'coop',''],'urgences/':['tele',8,3,3,'coop',''],'tueur/':['tele',20,3,1,'enquete','g'],
  'lac/':['tele',25,3,1,'enquete','g'],'plateau/':['tele',25,3,2,'quiz','g'],'sondage/':['tele',15,4,2,'quiz',''],'cachee/':['tele',12,2,2,'quiz',''],'crime/':['tele',20,3,1,'enquete','g'],
  'bac/':['tele',10,2,1,'quiz',''],'mensonge/':['tele',12,3,1,'bluff',''],'ouinon/':['tele',10,2,2,'voix',''],'bruitages/':['tele',10,2,2,'voix','t'],'repondeur/':['tele',10,2,2,'voix','t'],
  'journal/':['tele',12,3,2,'voix','t'],'traducteur/':['tele',10,2,2,'voix','t'],'bazar/':['tele',15,2,1,'quiz',''],
  'blindtest/':['tele',12,0,2,'musique','ts'],'hypno/':['tele',10,0,1,'magie',''],'preferes/':['tele',10,0,2,'debat',''],
  'soiree/?jeu=statues':['deux',8,0,3,'danse','td'],'soiree/?jeu=cercle':['deux',8,0,3,'danse','td'],'soiree/?jeu=piste':['deux',15,0,3,'danse','tds'],'soiree/?jeu=patate':['deux',8,0,2,'danse','d'],
  'soiree/?jeu=tableaux':['deux',8,0,2,'pose','d'],'soiree/?jeu=defile':['deux',8,0,2,'pose','td'],'soiree/?jeu=fleches':['deux',8,0,3,'danse','td'],'soiree/?jeu=radeau':['deux',7,0,3,'esquive','d'],
  'chaises/':['sol',10,0,3,'danse','t'],'statues/':['sol',10,0,3,'danse','ts'],'musique/?jeu=lave':['sol',8,0,3,'danse','tds'],
  'musique/?jeu=rail':['sol',6,0,3,'esquive','d'],'musique/?jeu=temple3d':['sol',6,0,3,'esquive','d'],'musique/?jeu=haie3d':['sol',6,0,3,'esquive','d'],'musique/?jeu=mur3d':['sol',6,0,3,'esquive','d'],
  'musique/?jeu=vague3d':['sol',6,0,3,'esquive','d'],'musique/?jeu=lasers':['sol',6,0,3,'esquive','d'],'musique/?jeu=geant':['sol',6,0,3,'esquive','d'],
  'musique/?jeu=dalles':['sol',6,0,2,'equilibre','d'],'musique/?jeu=lave3d':['sol',6,0,2,'equilibre','d'],'musique/?jeu=nenuphar':['sol',6,0,2,'equilibre','d'],'musique/?jeu=pont':['sol',6,0,2,'equilibre','d'],
  'musique/?jeu=corde3d':['sol',6,0,3,'rythme','d'],'musique/?jeu=marelle':['sol',6,0,3,'rythme','d'],'musique/?jeu=echo':['sol',6,0,2,'rythme','d'],'musique/?jeu=noeuds':['sol',7,0,2,'rire','d'],
  'flipper/':['sol',8,0,3,'esquive',''],'casse/':['sol',10,0,2,'infiltration',''],'chifoumi/':['sol',8,0,2,'duel',''],'voyante/':['sol',10,0,1,'magie',''],'pensees/':['sol',8,0,1,'magie',''],'ombres/':['sol',8,0,1,'pose',''],'carres/':['sol',7,0,3,'rythme','dx'],
  'aventure/?jeu=fragile':['sol',6,0,3,'esquive',''],'aventure/?jeu=ninja':['sol',7,0,3,'esquive',''],'aventure/?jeu=flaques':['sol',6,0,3,'esquive',''],'aventure/?jeu=banquise':['sol',6,0,3,'esquive',''],
  'aventure/?jeu=fruits':['sol',6,0,3,'esquive',''],'aventure/?jeu=tempete':['sol',6,0,3,'esquive',''],'aventure/?jeu=popcorn':['sol',6,0,3,'esquive','']};
const MINUIT='soiree/?jeu=minuit',OSCARS='oscars/';
/* Les trois ambiances. arr : minutes laissées aux invités pour arriver ; pause : entre deux jeux à la télé ; pSol : entre deux jeux au sol ;
   sol : durée du bloc au sol ; e : goût pour les jeux calmes, moyens, remuants ; gr : grands jeux dans la soirée, au plus */
const AMB=[{nom:'Posée',mot:'Des jeux assis, des quiz et des enquêtes, avec de longues pauses.',arr:40,pause:15,pSol:5,sol:25,e:[3,2,.6],gr:2},
  {nom:'Festive',mot:'Un peu de tout : un jeu assis, puis un jeu qui bouge.',arr:30,pause:12,pSol:4,sol:35,e:[1.6,3,2.4],gr:1},
  {nom:'Déchaînée',mot:'Ça bouge, ça danse, ça crie. Des pauses courtes.',arr:20,pause:8,pSol:3,sol:50,e:[.4,2,3],gr:1}];
const AVANCE=3,AVANCE_SOL=2,BASCULE=8,DEFAUT={deb:'20:00',fin:'02:00',n:8,amb:1,repas:{on:1,de:'21:00',a:'22:30'},minuit:1,osc:{on:1,h:''},sol:'auto',vote:1,spo:0,deux:0,hote:''};

const fiche=h=>{const f=FICHES[h];return f?{h,l:f[0],d:f[1],mn:f[2],e:f[3],g:f[4],o:f[5].includes('o'),gr:f[5].includes('g'),t:f[5].includes('t'),dur:f[5].includes('d'),spo:f[5].includes('s'),x:f[5].includes('x')}:null};
const hm=t=>{const d=new Date(t);return d.getHours()+'h'+String(d.getMinutes()).padStart(2,'0')};
const bon=s=>/^([01]?\d|2[0-3]):[0-5]\d$/.test(s||'');
/* un générateur de hasard qu'on peut rejouer : la même graine redonne le même programme */
function hasard(g){let a=(g>>>0)||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function regle(R){const o=Object.assign({},DEFAUT,R||{});o.repas=Object.assign({},DEFAUT.repas,R&&R.repas);o.osc=Object.assign({},DEFAUT.osc,R&&R.osc);
  if(!bon(o.deb))o.deb=DEFAUT.deb;if(!bon(o.fin))o.fin=DEFAUT.fin;if(!bon(o.repas.de)||!bon(o.repas.a))o.repas=Object.assign({},DEFAUT.repas,{on:0});if(!bon(o.osc.h))o.osc.h='';
  o.n=Math.max(2,Math.min(40,Math.round(+o.n)||DEFAUT.n));o.amb=[0,1,2].includes(+o.amb)?+o.amb:1;if(!['auto','repas','minuit','milieu','non'].includes(o.sol))o.sol='auto';
  o.hote=String(o.hote||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12);return o}
/* l'heure « hh:mm » le jour de t0 */
const aLHeure=(t0,s)=>{const m=/^(\d{1,2}):(\d{2})$/.exec(s),d=new Date(t0);d.setHours(+m[1],+m[2],0,0);return d.getTime()};
/* Le début et la fin de la soirée. Si l'heure de début est passée depuis moins longtemps que la soirée ne dure, la soirée est en cours :
   le programme part alors de maintenant, sauf si l'hôte prépare la prochaine (prochaine : vrai). */
function bornes(R,T,prochaine){let duree=(aLHeure(T,R.fin)-aLHeure(T,R.deb)+JOUR)%JOUR;if(duree<30*MIN)duree+=JOUR;let deb=aLHeure(T,R.deb);if(deb>T)deb-=JOUR;if(T-deb>=duree||prochaine)deb+=JOUR;return{deb,fin:deb+duree,encours:deb<=T}}
/* une heure de la soirée : la première fois que l'horloge l'affiche à partir d'une heure avant le début */
const dans=(deb,s)=>{let t=aLHeure(deb,s);while(t<deb-60*MIN)t+=JOUR;while(t>=deb+23*3600e3)t-=JOUR;return t};

/* ---------- le choix d'un jeu ---------- */
function note(f,c){const A=AMB[c.R.amb];let s=A.e[f.e-1];
  if(c.av&&c.av.g===f.g)s-=1.5;if(c.av2&&c.av2.g===f.g)s-=.6;
  if(c.R.amb===1&&c.av)s+=c.av.e>=3&&f.e<=2?.6:c.av.e<=1&&f.e>=2?.6:0;
  if(c.tard){s+=f.t?1.2:0;if(f.g==='enquete')s-=2;if(f.e===1)s-=.8}
  if(c.ouv)s+=f.o?4:-1;else if(f.o)s-=.4;
  if(f.gr)s+=c.grand?1.5:-9;
  if(c.lieu==='sol'&&f.l==='deux')s-=.3;if(c.lieu==='tele'&&f.l==='deux')s-=c.tard?.2:1.2;
  if(c.R.n>=9&&['quiz','voix','duel'].includes(f.g))s+=.5;if(c.R.n<=4&&['coop','adresse'].includes(f.g))s+=.5;
  return s+c.rnd()*1.4}
/* les jeux que le pilote peut prendre pour ce lieu : présents à l'accueil, assez d'invités, Spotify relié s'il le faut */
function possibles(R,cat,lieu,pris){const L=[];for(const h in FICHES){const f=fiche(h);if(pris.has(h)||(f.l!==lieu&&f.l!=='deux')||f.mn>R.n||(f.spo&&!R.spo))continue;if(cat&&!cat.some(c=>c.h===h))continue;L.push(f)}return L}
function choisit(c,place,cat,pris){let m=null,ms=-1e9;for(const f of possibles(c.R,cat,c.lieu,pris)){if(f.x||f.d>place)continue;const s=note(f,c);if(s>ms){ms=s;m=f}}return m}

/* ---------- la composition ---------- */
function compose(reglages,cat,T,graine,prochaine){const R=regle(reglages),A=AMB[R.amb],g=(graine>>>0)||(Math.random()*4e9>>>0),rnd=hasard(g),{deb,fin}=bornes(R,T,prochaine),t0=Math.max(deb,T),avis=[],F=[];
  const rond=t=>Math.round(t/(5*MIN))*5*MIN,mn=(()=>{const d=new Date(deb);d.setHours(24,0,0,0);return d.getTime()})();
  /* les rendez-vous fixes */
  if(T<deb+A.arr*MIN-5*MIN)F.push({k:'arrivee',t:deb,f:deb+A.arr*MIN});
  if(R.repas.on){const de=Math.max(dans(deb,R.repas.de),deb);let a=dans(deb,R.repas.a);if(a<=de)a+=JOUR;a=Math.min(a,fin);if(a>t0+5*MIN&&a-de>=10*MIN)F.push({k:'repas',t:de,f:a});else if(a>t0+5*MIN)avis.push('Le repas ne tient pas dans la soirée : je l’ai laissé de côté.')}
  const minuit=R.minuit&&mn>t0+10*MIN&&mn<=fin-5*MIN;if(minuit)F.push({k:'minuit',t:mn-8*MIN,f:mn+10*MIN});
  if(R.osc.on){let t=R.osc.h?dans(deb,R.osc.h):rond(fin-45*MIN);if(minuit&&t>mn-30*MIN&&t<mn+15*MIN)t=mn+20*MIN;
    if(t<t0+20*MIN||t>fin-5*MIN)avis.push('La cérémonie des Oscars ne tient pas dans la soirée à cette heure-là : je l’ai laissée de côté.');else F.push({k:'oscars',t,f:Math.min(fin,t+18*MIN)})}
  F.sort((a,b)=>a.t-b.t);
  /* deux rendez-vous qui se chevauchent : minuit ne bouge pas, l'autre passe après */
  for(let i=1;i<F.length;i++){const a=F[i-1],b=F[i];if(b.t<a.f){if(b.k==='minuit'&&a.k!=='arrivee'){const d=a.f-a.t;a.t=b.f;a.f=a.t+d;F.sort((x,y)=>x.t-y.t);i=0}else{const d=b.f-b.t;b.t=a.f;b.f=Math.min(fin,b.t+d)}}}
  for(let i=F.length-1;i>=0;i--)if(F[i].f-F[i].t<5*MIN||F[i].t>=fin)F.splice(i,1);
  /* les fenêtres libres entre eux : {a, b, av : ce qui précède, ap : ce qui suit} */
  const W=[];{let a=t0,av='debut';for(const f of F){if(f.t>a)W.push({a,b:f.t,av,ap:f.k});a=Math.max(a,f.f);av=f.k}if(fin>a)W.push({a,b:fin,av,ap:'fin'})}
  const APRES={debut:4,arrivee:0,repas:5,minuit:5,oscars:5,bascule:3},AVANT={repas:5,minuit:2,oscars:5,bascule:2,fin:0};
  const S=[];let no=0;const pose=o=>{S.push(Object.assign({id:'c'+(++no),e:'prevu'},o));return S[S.length-1]};
  for(const f of F)pose({k:f.k,t:f.t,d:Math.round((f.f-f.t)/MIN),...(f.k==='minuit'?{h:MINUIT,l:'tele'}:f.k==='oscars'?{h:OSCARS,l:'tele'}:{})});
  /* le bloc au sol : un seul, là où l'hôte l'a voulu */
  let mode=R.sol;const repas=F.find(f=>f.k==='repas'),bas=R.deux?0:BASCULE;
  if(mode==='auto')mode=repas?'repas':minuit?'minuit':'milieu';if(mode==='repas'&&!repas)mode=minuit?'minuit':'milieu';if(mode==='minuit'&&!minuit)mode=repas?'repas':'milieu';
  let bloc=null;
  if(mode!=='non'&&possibles(R,cat,'sol',new Set()).length){let w=null,d0=0,pendant=false;
    if(mode==='repas'){w=W.find(x=>x.av==='repas');pendant=!!w&&repas.f-Math.max(repas.t,t0)>=15*MIN;d0=pendant?AVANCE*MIN:(bas+AVANCE)*MIN}
    else if(mode==='minuit'){w=W.find(x=>x.av==='minuit');d0=(bas+AVANCE)*MIN}
    else{w=W.filter(x=>x.b-x.a>=(A.sol+2*bas+20)*MIN).sort((x,y)=>(y.b-y.a)-(x.b-x.a))[0];if(w)d0=rond((w.b-w.a-(A.sol+2*bas)*MIN)/2)+bas*MIN}
    if(w){const a=w.a+d0,suite=w.ap!=='fin'||w.b-(a+A.sol*MIN)>=(bas+25)*MIN,b=Math.min(a+A.sol*MIN,w.b-(suite?bas:0)*MIN-(AVANT[w.ap]||0)*MIN);
      if(b-a>=12*MIN){bloc={a,b,w,suite};
        if(bas){pose({k:'bascule',vers:'sol',t:pendant?repas.f-10*MIN:a-(bas+AVANCE)*MIN,d:pendant?10:bas});if(suite)pose({k:'bascule',vers:'tele',t:b,d:bas})}
        /* la fenêtre se coupe en deux autour du bloc */
        const i=W.indexOf(w),avant={a:w.a,b:bas&&!pendant?a-(bas+AVANCE)*MIN:mode==='milieu'?a-AVANCE*MIN:w.a,av:w.av,ap:'bascule'},apres={a:b+(suite?bas:0)*MIN,b:w.b,av:'bascule',ap:w.ap};
        W.splice(i,1,...[avant,apres].filter(x=>x.b-x.a>=8*MIN))}
      else avis.push('Pas assez de temps pour les jeux au sol à ce moment-là : je les ai laissés de côté.')}
    else avis.push('Pas assez de temps pour les jeux au sol à ce moment-là : je les ai laissés de côté.')}
  /* on remplit : le bloc au sol, puis les fenêtres de la télé dans l'ordre de la soirée */
  const pris=new Set();let grands=0,nJeux=0;const c={R,rnd,av:null,av2:null,lieu:'tele',tard:false,ouv:false,grand:false};
  const suit=f=>{c.av2=c.av;c.av=f;pris.add(f.h)};
  const remplis=(a,b,lieu,pause,fenetre)=>{let t=a,premier=true;c.lieu=lieu;c.av=c.av2=null;
    for(;;){const place=(b-t)/MIN;if(place<5)break;c.tard=minuit?t>=mn:new Date(t).getHours()<6;c.ouv=lieu==='tele'&&nJeux<2&&!c.tard&&(!repas||t<repas.t)&&(!bloc||t<bloc.a);
      c.grand=lieu==='tele'&&grands<A.gr&&!c.tard&&premier&&place>=28&&(!repas||fenetre.av==='repas'||F.every(f=>f.k!=='repas'||f.f<=t));
      const f=choisit(c,place,cat,pris);if(!f)break;if(f.gr)grands++;if(lieu==='tele')nJeux++;
      pose({k:'jeu',h:f.h,l:lieu,t,d:f.d,...(f.dur?{dur:1}:{})});suit(f);t+=(f.d+pause)*MIN;premier=false}};
  if(bloc)remplis(bloc.a,bloc.b,'sol',A.pSol,null);
  for(const w of W){const a=w.a+(APRES[w.av]||0)*MIN,b=w.b-(AVANT[w.ap]||0)*MIN;
    /* après une cérémonie qui clôt la soirée, plus de jeu : on reste sur les lauréats, la musique et les photos */
    if(w.av==='oscars'&&w.ap==='fin'&&w.b-w.a<=40*MIN)continue;if(b-a>=5*MIN)remplis(a,b,'tele',A.pause,w)}
  pose({k:'fin',t:fin,d:0});S.sort((x,y)=>x.t-y.t||(x.k==='fin')-(y.k==='fin'));
  /* les invités votent avant un jeu s'il reste au moins six minutes de pause devant lui, sauf pour le tout premier */
  if(R.vote){let vu=0,fp=0;for(const s of S){if(s.k==='jeu'){if(vu++&&s.t-fp>=6*MIN)s.vo=1}if(s.k!=='fin'&&s.k!=='bascule')fp=Math.max(fp,s.t+s.d*MIN)}}
  if(!S.some(s=>s.k==='jeu'))avis.push('Aucun jeu ne tient dans ces horaires.');
  if(!R.spo)avis.push('Les jeux pilotés par Spotify sont laissés de côté : Spotify n’est pas relié sur l’écran des jeux.');
  return{v:1,deb,fin,graine:g,R,S,avis}}

/* ---------- pendant la soirée ---------- */
const fixe=s=>s.k!=='jeu'&&s.k!=='bascule';
/* d'autres jeux pour ce créneau : même lieu, pas déjà au programme, pas plus longs que la place qu'il a (ou que maxi minutes) */
function autres(P,s,cat,combien,graine,maxi){const pris=new Set(P.S.filter(x=>x.k==='jeu'&&x.e!=='saute').map(x=>x.h)),i=P.S.indexOf(s),av=P.S.slice(0,i).reverse().find(x=>x.k==='jeu'&&x.e!=='saute'),
    c={R:P.R,rnd:hasard((graine>>>0)||(P.graine^(i+1)*2654435761)),av:av?fiche(av.h):null,av2:null,lieu:s.l,tard:new Date(s.t).getHours()<6,ouv:false,grand:false},
    place=maxi||Math.max(s.d,Math.min(s.d+6,placeDe(P,s))),L=possibles(P.R,cat,s.l,pris).filter(f=>f.d<=place&&!f.gr).map(f=>[note(f,c)+(f.x?-3:0),f]).sort((a,b)=>b[0]-a[0]).map(x=>x[1].h);
  return combien?L.slice(0,combien):L}
/* les minutes dont un jeu dispose avant le prochain rendez-vous fixe ou la fin. Avant une bascule il peut déborder de huit minutes :
   elle attendra, et c'est la suite qui s'allégera. */
function placeDe(P,s){const i=P.S.indexOf(s),n=P.S.slice(i+1).find(x=>x.e==='prevu'&&(fixe(x)||x.k==='bascule'));return n?(n.t-s.t)/MIN-({repas:5,minuit:2,oscars:5,bascule:-8,fin:0}[n.k]||0):1e9}
/* La soirée a pris du retard (ou de l'avance) : T est l'heure qu'il est, libre le moment où l'écran des jeux sera libre.
   Les jeux à venir glissent sans jamais mordre sur un rendez-vous fixe ; celui qui ne tient plus est remplacé par un plus court, sinon passé. */
function recale(P,T,cat){const A=AMB[P.R.amb],X=P.essai||{},sec=(k,d)=>typeof X[k]==='number'&&X[k]>=0?X[k]*1000:d,souffle=s=>sec('pause',(s.l==='sol'?A.pSol:Math.min(A.pause,6))*MIN),calme=s=>s.k==='repas'||s.k==='arrivee';
  /* libre : le moment où un jeu peut partir. ecran : le moment où les écrans de jeu sont libres (un branchement peut se faire pendant le repas). */
  let libre=T,ecran=T,ecart=0;
  for(const s of P.S){if(s.e==='fait'||s.e==='saute'||s.k==='fin')continue;const avance=s.l==='sol'?sec('avanceSol',AVANCE_SOL*MIN):sec('avance',AVANCE*MIN),fin=()=>s.t+s.d*MIN;
    if(s.e!=='prevu'||s.vite||fixe(s)){libre=Math.max(libre,fin());if(!calme(s))ecran=Math.max(ecran,fin());ecart=s.k==='jeu'?souffle(s):s.k==='bascule'?sec('avance',AVANCE*MIN):0;continue}
    /* tp : l'heure prévue au programme. On la garde, pour y revenir dès que le retard est résorbé. */
    if(s.tp==null)s.tp=s.t;
    if(s.k==='bascule'){s.t=Math.max(s.tp,ecran);ecran=fin();libre=Math.max(libre,ecran);ecart=sec('avance',AVANCE*MIN);continue}
    /* un jeu ne part jamais avant son heure ; en retard, il lui faut la pause d'après le jeu précédent, et toujours le temps de son annonce */
    const t0=s.tp;s.t=Math.max(s.tp,libre+Math.max(ecart,libre<=T?avance:0));const place=placeDe(P,s);
    /* un jeu choisi par l'hôte lui-même n'est ni remplacé ni passé : c'est la suite qui s'arrange */
    if(s.d>place+1&&!s.choisi){const L=cat!==false?autres(P,s,cat,1,0,Math.floor(place)):[];if(L.length&&place>=5){const f=fiche(L[0]);s.h=f.h;s.d=f.d;s.rem=1;if(f.dur)s.dur=1;else delete s.dur}else{s.t=t0;s.e='saute';s.rai='retard';continue}}
    libre=ecran=fin();ecart=souffle(s)}
  return P}
const suivant=P=>P.S.find(s=>s.e==='prevu'||s.e==='annonce')||null;

const API={FICHES,AMB,DEFAUT,MINUIT,OSCARS,AVANCE,AVANCE_SOL,BASCULE,MIN,fiche,hm,regle,bornes,compose,autres,recale,placeDe,suivant,fixe,hasard};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else racine.PILOTE_PROG=API;
})(typeof window!=='undefined'?window:globalThis);
