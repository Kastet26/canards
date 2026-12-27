/* Les alertes surprises de la soirée : d'un coup, tous les écrans et tous les téléphones annoncent la même chose, avec le son et les lumières.
   Ce fichier porte le catalogue des alertes et tout ce qu'il faut pour en montrer une : décor animé, textes, compte à rebours, danseurs, gages, sons.
   Il sert sur les écrans (ensemble/alertes.js décide quand, et prévient les autres écrans et les téléphones), sur les téléphones des invités
   (lib/applis.js le charge à la première alerte) et sur la télécommande de l'hôte (pour la liste).

   AJOUTER UNE ALERTE : une entrée de plus dans LISTE, plus bas. Elle paraît toute seule sur la télécommande et dans le tirage au hasard.
     nom, resume, dure   ce que lit l'hôte sur la télécommande
     regle               la consigne, affichée pendant l'annonce
     c:[c1,c2]           ses deux couleurs ; decor : 'lave', 'disco' ou 'nuit' (DECORS ; un décor de plus = un fragment de shader de plus)
     lum                 l'ambiance des lampes pendant l'alerte (catalogue de lib/lumieres.js) ; vol : le volume de la musique, en proportion
     zik:1               si aucune musique ne joue, l'alerte joue la sienne pendant l'étape « danse » ; calme:1 : pas de sirène à l'annonce
     tire(hasard)        ses tirages au sort, ajoutés aux paramètres p (p.s : graine, p.g : numéro du gage)
     plan(p)             la suite de ses étapes [{g, d, …}] : g le genre, d la durée en secondes. Les genres :
        annonce   le cri, le nom et la règle                          compte   le compte à rebours d'une seconde en une seconde (d = le nombre)
        tenir     un minuteur à vider                                 danse    les danseurs montrent un pas toutes les dp secondes (pas:[…])
        veille    l'alerte se réduit à un bandeau, l'écran reste visible (mots:[…], qui tournent)
        gage      la fin : le gage de ceux qui ont perdu (qui : « Tu as touché le sol ? »)
     Dans une étape : petit, titre, texte (le panneau du haut), n:[de,à] et f:[de,à] (ce que le décor en fait : niveau, fin), son:[[nom,quand,…]],
     regle:'d' (sa durée est le paramètre p.d, que l'hôte peut abréger).

   Rien ne clignote : les fondus durent au moins un quart de seconde, ce qui bat le fait une fois par seconde au plus, et les décors coulent lentement.

     ALERTES.LISTE                      le catalogue           ALERTES.tire(id) → p     ALERTES.duree(id,p) → secondes
     ALERTES.montre(id,n,p,{mode,depuis,ac,zik,surEtape,surFin})   montre l'alerte n (mode : 'mur', 'sol' ou 'tel' ; depuis : millisecondes déjà passées ;
                                        ac : le contexte audio si cet écran sonne ; zik() : vrai si l'alerte doit jouer sa musique)
     ALERTES.regle(n,p)   ALERTES.abrege(n) → p   ALERTES.cale(n,ms)   ALERTES.coupe(n)      ALERTES.cours → {id,n,p,t,total,g,reste} ou null
     ALERTES.recoit(o)                  sur un téléphone : ce que l'écran vient d'annoncer */
(()=>{
if(window.ALERTES)return;
const RACINE=new URL('../',document.currentScript.src).href,TAU=Math.PI*2,RAD=Math.PI/180,BPM=124;
const borne=(x,a,b)=>Math.max(a,Math.min(b,x)),mel=(a,b,k)=>a+(b-a)*k,doux=k=>k*k*(3-2*k);
const alea=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* un texte reste affiché le temps d'être lu en entier, de loin */
const lecture=s=>Math.max(7,3.2+.55*String(s).trim().split(/\s+/).length);

/* ---------- les poses du mannequin. Angles en degrés : 0 vers le bas, 90 vers la droite de l'image, 180 vers le haut.
   bg, bd : bras gauche et droit [bras, avant-bras] ; jg, jd : jambes [cuisse, tibia] ; t : le buste penche ; h : la tête ; x : le bassin se décale ---------- */
const POSES={
  pingouin:{bg:[-8,-64],bd:[8,64],jg:[-10,-4],jd:[10,4]},
  poule:{t:10,h:-10,bg:[-70,26],bd:[70,-26],jg:[-24,12],jd:[24,-12]},
  salut:{t:36,h:10,x:-.08,bg:[-6,62],bd:[58,104]},
  robot:{bg:[-90,-180],bd:[90,0],jg:[-9,-9],jd:[9,9]},
  heron:{jd:[58,-48],bg:[-100,-78],bd:[100,78]},
  moonwalk:{t:-7,jg:[-30,-34],jd:[16,-8],bg:[-34,18],bd:[26,58]},
  muscles:{bg:[-100,168],bd:[100,-168],jg:[-14,-6],jd:[14,6]},
  chanteur:{t:-5,h:-12,bd:[100,240],bg:[-112,-100],jg:[-12,-4],jd:[16,8]},
  serveur:{bd:[62,172],bg:[-10,30],t:2},
  coeur:{bg:[-160,125],bd:[160,-125]},
  calin:{t:4,h:8,x:.03,bg:[-100,-160],bd:[55,-40],jg:[-12,-4],jd:[14,6]},
  dab:{t:-6,h:26,bg:[104,128],bd:[124,124]},
  statue:{t:-4,bg:[-96,-176],bd:[40,-40],jd:[40,-30]},
  ballerine:{bg:[-152,138],bd:[152,-138],jd:[40,36]},
  sumo:{jg:[-62,12],jd:[62,-12],bg:[-38,14],bd:[38,-14]},
  guitare:{t:-9,h:-8,bg:[-78,-114],bd:[32,-72],jg:[-20,-6],jd:[24,6]},
  honte:{t:6,h:12,bg:[-150,80],bd:[150,-80]},
  garde:{bd:[130,-113],jg:[-3,0],jd:[3,0]},
  saute:{saut:.2,bg:[-150,-165],bd:[150,165],jg:[-22,16],jd:[22,-16]},
  pattes:{t:8,bg:[-34,158],bd:[34,-158],jg:[-16,8],jd:[16,-8]},
  mime:{bg:[-72,-152],bd:[72,152],jg:[-10,-4],jd:[10,4]},
  toast:{t:-3,bd:[125,160]},
  nage:{t:26,h:-16,bg:[-118,-98],bd:[62,104],jg:[-12,-22],jd:[20,30]},
  selfie:{t:-4,h:-8,bd:[124,130],bg:[-128,-150]},
  main:{bd:[150,172]}};

/* ---------- les gages : le texte et la pose qui l'illustre. Courts, sans danger, et drôles à regarder ---------- */
const GAGES=[
  ['Marche comme un pingouin jusqu’à ta prochaine boisson.','pingouin'],
  ['Imite une poule pendant dix secondes. Avec les ailes.','poule'],
  ['Fais la révérence à chaque personne de la pièce.','salut'],
  ['Parle comme un robot jusqu’à la fin de la chanson.','robot'],
  ['Tiens dix secondes sur une jambe, les yeux fermés.','heron'],
  ['Traverse le salon en moonwalk.','moonwalk'],
  ['Montre tes muscles : quelqu’un te prend en photo pour le mur.','muscles'],
  ['Chante le prochain refrain, micro imaginaire en main.','chanteur'],
  ['Tu es serveur : apporte un verre d’eau à quelqu’un, avec le style.','serveur'],
  ['Fais un cœur avec les bras à la personne à ta gauche.','coeur'],
  ['Danse un slow avec un coussin jusqu’à la fin de la chanson.','calin'],
  ['Un dab devant tout le monde. Oui, encore.','dab'],
  ['Fais la statue jusqu’à ce que quelqu’un te fasse rire.','statue'],
  ['Trois pas de danse classique, sur les pointes.','ballerine'],
  ['Dix squats, en comptant à voix haute.','sumo'],
  ['Solo de guitare imaginaire, dix secondes, à fond.','guitare'],
  ['Raconte ta pire honte en dix secondes chrono.','honte'],
  ['Appelle tout le monde « chef » pendant dix minutes.','garde'],
  ['Fais le tour de la table en sautillant.','saute'],
  ['Dis « miaou » à la fin de chaque phrase pendant cinq minutes.','pattes'],
  ['Mime ton métier jusqu’à ce que quelqu’un trouve.','mime'],
  ['Porte un toast à la personne de ton choix.','toast'],
  ['Nage jusqu’au canapé. Sur la moquette, oui.','nage'],
  ['Ton prochain selfie se fait avec une grimace, et il part sur le mur.','selfie'],
  ['Tape dans la main de tous les invités, un par un.','main'],
  ['Fais un compliment sincère à trois personnes.','coeur'],
  ['Imite quelqu’un de la soirée : aux autres de deviner qui.','mime'],
  ['Présente la météo de demain, avec les gestes.','salut']];

/* ---------- les pas de danse : n le nom, t la consigne, a ce que font ceux qui sont assis, k les poses (une par temps, r temps chacune) ---------- */
const PAS=[
  {n:'Les bras en l’air',t:'On balance de gauche à droite, tous ensemble.',a:'Pareil, sans te lever.',k:[{x:-.05,t:-7,bg:[-150,-140],bd:[196,206]},{x:.05,t:7,bg:[-196,-206],bd:[150,140]}]},
  {n:'Le disco',t:'Un doigt vers le ciel, puis vers le sol.',a:'Le bras suffit.',k:[{x:.04,t:-6,bd:[142,142],bg:[-46,36],jd:[10,4]},{x:-.04,t:8,bd:[-28,-34],bg:[-46,36],jd:[16,-8]}]},
  {n:'Le robot',t:'Coudes à angle droit, gestes saccadés.',a:'Un robot assis reste un robot.',k:[{h:-8,bg:[-90,-180],bd:[90,0]},{h:8,bg:[-90,0],bd:[90,180]}]},
  {n:'Le twist',t:'On descend en tournant les genoux.',a:'Tourne les épaules.',k:[{t:-6,jg:[-34,6],jd:[-14,24],bg:[-52,-122],bd:[42,102]},{t:6,jg:[14,-24],jd:[34,-6],bg:[-42,-102],bd:[52,122]}]},
  {n:'La danse des épaules',t:'Une épaule, puis l’autre. Le reste ne bouge pas.',a:'Celle-ci est pour toi.',k:[{t:-10,h:10,bg:[-24,-96],bd:[30,100]},{t:10,h:-10,bg:[-30,-100],bd:[24,96]}]},
  {n:'Le lasso',t:'Fais tourner ton lasso et galope sur place.',a:'Galope avec les genoux.',k:[{x:-.02,bd:[158,-150],bg:[-46,36],jg:[-44,12]},{x:.02,bd:[200,150],bg:[-46,36],jd:[44,-12]}]},
  {n:'L’auto-stop',t:'Deux pouces à droite, deux pouces à gauche.',a:'Pareil, sans te lever.',r:2,k:[{t:8,x:.05,bg:[-18,104],bd:[62,104]},{t:-8,x:-.05,bg:[-62,-104],bd:[18,-104]}]},
  {n:'Le nageur',t:'Deux brasses, puis on se pince le nez et on coule.',a:'Nage sur ta chaise.',k:[{bg:[-104,-172],bd:[104,172]},{bg:[-82,-58],bd:[82,58]},{bg:[-104,-172],bd:[104,172]},{bg:[-82,-58],bd:[82,58]},
    {bd:[-60,175],bg:[-172,-176]},{bd:[-60,175],bg:[-176,-172],jg:[-42,24],jd:[42,-24]},{bd:[-60,175],bg:[-172,-176]},{bd:[-60,175],bg:[-176,-172],jg:[-42,24],jd:[42,-24]}]},
  {n:'Le solo de guitare',t:'Guitare imaginaire, grimace obligatoire.',a:'Pareil, en plus rock.',k:[{t:-10,h:-8,bg:[-78,-116],bd:[34,-74],jg:[-20,-6],jd:[24,6]},{t:-14,h:-14,bg:[-74,-112],bd:[22,-40],jg:[-26,-2],jd:[24,6]}]},
  {n:'Tape des mains',t:'Au-dessus de la tête, en rythme.',a:'Pareil, bien haut.',k:[{bg:[-148,-172],bd:[148,172]},{bg:[-170,140],bd:[170,-140]}]},
  {n:'Le pogo',t:'On saute sur place, les bras en l’air.',a:'Tape des pieds.',k:[{jg:[-26,16],jd:[26,-16],bg:[-34,-62],bd:[34,62]},{saut:.2,bg:[-158,-170],bd:[158,170]}]},
  {n:'Les mains sur les hanches',t:'On roule du bassin, sans rougir.',a:'Remue sur ta chaise.',k:[{x:-.08,t:10,bg:[-46,36],bd:[46,-36]},{x:.08,t:-10,bg:[-46,36],bd:[46,-36]}]},
  {n:'L’arroseur',t:'Une main derrière la tête, l’autre arrose le salon.',a:'Arrose tes voisins.',k:[{t:-4,bg:[-112,142],bd:[122,122]},{t:4,bg:[-112,142],bd:[62,62]}]}];
const FINALS=[
  {n:'Danse libre',t:'Ta danse la plus ridicule, jusqu’au bout !',a:'Les bras, la tête, tout ce qui bouge.',libre:1},
  {n:'La chenille',t:'Les mains sur les épaules de devant, et on fait le tour du salon !',a:'Debout, c’est la chenille.',serre:1,k:[{bg:[62,84],bd:[80,90],jg:[-38,14]},{bg:[62,84],bd:[80,90],jd:[38,-14]}]}];
/* six pas pour une minute : cinq tirés au sort, puis un final */
function suite(s){const r=alea(s),L=PAS.map((p,i)=>i);for(let i=L.length-1;i>0;i--){const j=r()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return[...L.slice(0,5).map(i=>PAS[i]),FINALS[r()<.3?1:0]]}

/* ---------- le catalogue ---------- */
const LISTE={
  lave:{nom:'Le sol est en lave',resume:'5 secondes pour ne plus toucher le sol, puis on tient 10 secondes.',dure:'30 s',regle:'5 secondes pour ne plus toucher le sol !',c:['#ff8a1f','#ffe2b0'],decor:'lave',lum:'lave',
    plan:p=>[{g:'annonce',d:4.5,n:[0,.13],son:[['sirene',0,3]]},
      {g:'compte',d:5,n:[.13,1],petit:'Le sol est en lave',titre:'Plus personne ne touche le sol !',texte:'Canapé, chaise, coussin : tout est bon.'},
      {g:'tenir',d:10,n:[1,1],petit:'Le sol est en lave',titre:'Tenez bon !',texte:'Le premier qui pose un pied a un gage.',son:[['bulles',0,10],['vapeur',9.7]]},
      {g:'gage',n:[1,1],f:[0,1,4],qui:'Tu as touché le sol ?',apres:'La lave se retire : vous pouvez redescendre.',son:[['accord',.15]]}]},
  danse:{nom:'Alerte générale de danse',resume:'60 secondes : tout le monde danse, même ceux qui sont assis.',dure:'1 min 15',regle:'60 secondes : tout le monde danse, même assis !',c:['#ff4fb8','#bfeaff'],decor:'disco',lum:'danse',vol:1.2,zik:1,
    plan:p=>[{g:'annonce',d:5.5,n:[0,1,1.5],son:[['sirene',0,3]]},
      {g:'danse',d:60,dp:10,n:[1,1],pas:suite(p.s|0)},
      {g:'gage',n:[1,1],f:[0,1,3],qui:'Tu n’as pas dansé ?',apres:'Fin de l’alerte. Bravo, vous pouvez souffler !',son:[['sirene',0,1.5],['applaud',1.2,4]]}]},
  chut:{nom:'Alerte chuchotement',resume:'On ne parle plus qu’en chuchotant, jusqu’à la sirène de fin (une à deux minutes et demie).',dure:'2 min environ',regle:'On ne parle plus qu’en chuchotant, jusqu’à la sirène de fin.',cri:'Chut…',calme:1,
    c:['#9fbcff','#dbe6ff'],decor:'nuit',lum:'nuit',vol:.4,tire:r=>({d:Math.round(75+r()*75)}),
    plan:p=>[{g:'annonce',d:8.5,n:[0,1,1.5],son:[['ding',0,660],['ding',.55,495],['chut',1.3]]},
      {g:'veille',d:borne(+p.d||110,1,600),regle:'d',mots:['Chut… on chuchote','Même pour demander un verre','Les fous rires se chuchotent aussi','Le premier qui parle fort a un gage','On articule, on ne crie pas','Chuchoter n’empêche pas de danser','Psst… ça marche aussi avec les mains']},
      {g:'gage',n:[1,1],f:[0,1,3],qui:'Tu as parlé fort ?',apres:'Fin de l’alerte : vous pouvez reparler, et même crier.',son:[['sirene',0,3],['applaud',2.4,3.5]]}]}};
function plan(id,p){const A=LISTE[id];if(!A)return null;p=p||{};const G=GAGES[((p.g|0)%GAGES.length+GAGES.length)%GAGES.length],E=A.plan(p);let t=0;
  for(const e of E){if(e.g==='gage'){e.gage=G;e.d=e.d||lecture(G[0])+2}e.t=t;t+=e.d}return{E,total:t}}
const duree=(id,p)=>{const P=plan(id,p);return P?P.total:0};
/* les tirages d'une alerte. Les gages sortent d'un paquet battu, gardé dans ce navigateur : on ne retombe pas deux fois sur le même. */
function tire(id){const A=LISTE[id];if(!A)return null;const p={s:Math.random()*2147483647|0};let D=[];try{D=JSON.parse(localStorage.getItem('al_gages'))||[]}catch(e){}
  if(!Array.isArray(D)||!D.length||D.some(i=>!(i>=0&&i<GAGES.length))){D=GAGES.map((g,i)=>i);for(let i=D.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[D[i],D[j]]=[D[j],D[i]]}}
  p.g=D.pop();try{localStorage.setItem('al_gages',JSON.stringify(D))}catch(e){}
  return A.tire?{...p,...A.tire(alea(p.s))}:p}

/* ---------- le mannequin ---------- */
const DEF={x:0,saut:0,t:0,h:0,bg:[-14,-8],bd:[14,8],jg:[-6,-3],jd:[6,3]},CU=.36,TI=.36;
/* le sol est en y = 0, le mannequin mesure 1,6 : ses pieds restent posés, sauf quand il saute */
function pantin(c,P,o={}){P={...DEF,...P};const dir=a=>[Math.sin(a*RAD),Math.cos(a*RAD)];
  const cu=P.assis?CU*.5:CU;if(P.assis){P.jg=[-40,P.jg[1]*.3-3];P.jd=[40,P.jd[1]*.3+3];P.saut=0}
  const bas=A=>cu*Math.cos(A[0]*RAD)+TI*Math.cos(A[1]*RAD),hx=P.x,hy=-Math.max(bas(P.jg),bas(P.jd),.25)-P.saut,[ux,uy]=dir(180-P.t),px=-uy,py=ux,cou=[hx+ux*.5,hy+uy*.5],S=[],C=[];
  const membre=(x,y,A,L,W)=>{const[a,b]=dir(A[0]),[e,f]=dir(A[1]),x1=x+a*L[0],y1=y+b*L[0],x2=x1+e*L[1],y2=y1+f*L[1];S.push([x,y,x1,y1,W[0]],[x1,y1,x2,y2,W[1]]);return[x2,y2]};
  const pg=membre(hx-px*.1,hy-py*.1,P.jg,[cu,TI],[.155,.118]),pd=membre(hx+px*.1,hy+py*.1,P.jd,[cu,TI],[.155,.118]);
  S.push([pg[0],pg[1]-.012,pg[0]-.1,pg[1]+.008,.085],[pd[0],pd[1]-.012,pd[0]+.1,pd[1]+.008,.085]);
  const eg=[cou[0]-px*.2-ux*.035,cou[1]-py*.2-uy*.035],ed=[cou[0]+px*.2-ux*.035,cou[1]+py*.2-uy*.035],mg=membre(eg[0],eg[1],P.bg,[.28,.26],[.105,.085]),md=membre(ed[0],ed[1],P.bd,[.28,.26],[.105,.085]);
  C.push([mg[0],mg[1],.062],[md[0],md[1],.062]);const[tx,ty]=dir(180-P.t-P.h);S.push([cou[0],cou[1],cou[0]+tx*.1,cou[1]+ty*.1,.1]);C.push([cou[0]+tx*.215,cou[1]+ty*.215,.145]);
  const T=[[cou[0]-px*.2,cou[1]-py*.2],[cou[0]+px*.2,cou[1]+py*.2],[hx+px*.125,hy+py*.125],[hx-px*.125,hy-py*.125]];
  c.lineCap=c.lineJoin='round';
  if(P.assis){c.strokeStyle=c.fillStyle=o.siege||'#3a2a33';c.lineWidth=.05;for(const k of[-1,1]){c.beginPath();c.moveTo(hx+k*.3,0);c.lineTo(hx+k*.3,hy-.64);c.stroke()}c.beginPath();c.moveTo(hx-.3,hy-.64);c.lineTo(hx+.3,hy-.64);c.moveTo(hx-.3,hy-.5);c.lineTo(hx+.3,hy-.5);c.stroke();c.lineWidth=.08;c.beginPath();c.moveTo(hx-.3,hy+.11);c.lineTo(hx+.3,hy+.11);c.stroke()}
  const passe=(plus,coul)=>{c.strokeStyle=c.fillStyle=coul;for(const[x1,y1,x2,y2,w]of S){c.lineWidth=w+plus;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
    c.lineWidth=.085+plus;c.beginPath();c.moveTo(T[0][0],T[0][1]);for(let i=1;i<4;i++)c.lineTo(T[i][0],T[i][1]);c.closePath();c.fill();c.stroke();
    for(const[x,y,r]of C){c.beginPath();c.arc(x,y,r+plus/2,0,TAU);c.fill()}};
  if(o.bord)passe(o.lb||.05,o.bord);passe(0,o.corps||'#111')}
const entre2=(A,B,k)=>{const o={};for(const c of['x','saut','t','h'])o[c]=mel(A[c]||0,B[c]||0,k);for(const c of['bg','bd','jg','jd']){const a=A[c]||DEF[c],b=B[c]||DEF[c];o[c]=[mel(a[0],b[0],k),mel(a[1],b[1],k)]}return o};
/* la pose d'un pas au temps b : on tient la pose, puis on file vers la suivante pour y arriver pile sur le temps */
function posePas(pas,b){const K=pas.k,q=b/(pas.r||1),i=Math.floor(q),f=q-i;return entre2(K[i%K.length],K[(i+1)%K.length],doux(borne((f-.42)/.58,0,1)))}
const TEINTES=['#ff4fb8','#35d6ff','#ffb42e','#9b6bff','#4dffa0','#ff6b5b','#ffe14d'];
function dessineDanse(cv,pas,b,graine){const c=cv.getContext('2d'),W=cv.width,H=cv.height,serre=pas.serre?.74:1.3,N=borne(Math.floor((W/(H*.45)-.75)/1.3),1,7),e=Math.min(H*.45,W/(N*serre+.75)),sol=H*.95;c.clearRect(0,0,W,H);
  for(let i=0;i<N;i++){const m=pas.libre?PAS[(i*4+graine)%PAS.length]:pas,assis=N>2&&i===1&&!pas.serre;let P=posePas(m,b+(pas.serre?i*.5:0));
    if(assis)P={...P,assis:1,x:P.x*.3};else P.saut=(P.saut||0)+.012*(1-Math.cos(TAU*b));
    const x=W/2+(i-(N-1)/2)*e*serre,t=TEINTES[(i+graine)%TEINTES.length];
    c.save();c.translate(x,sol);c.fillStyle='#0007';c.beginPath();c.ellipse(P.x*e,e*.02,e*.3,e*.045,0,0,TAU);c.fill();c.scale(e,e);
    c.shadowColor=t;c.shadowBlur=e*.16;pantin(c,P,{bord:t,lb:.04,corps:t,siege:t});c.shadowBlur=0;pantin(c,P,{corps:'#0d0714',siege:'#4a3a5e'});c.restore()}}
function dessinePose(cv,cle,A){const T=cv.width,c=cv.getContext('2d');c.clearRect(0,0,T,T);c.save();c.scale(T,T);
  const g=c.createRadialGradient(.5,.4,.04,.5,.5,.5);g.addColorStop(0,'#fffaf0');g.addColorStop(.72,'#ffe9c4');g.addColorStop(1,A.c[0]);c.fillStyle=g;c.beginPath();c.arc(.5,.5,.47,0,TAU);c.fill();
  c.save();c.beginPath();c.arc(.5,.5,.455,0,TAU);c.clip();c.fillStyle='#2a140a26';c.beginPath();c.ellipse(.5,.855,.27,.03,0,0,TAU);c.fill();c.translate(.5,.85);c.scale(.42,.42);pantin(c,POSES[cle]||{},{corps:'#24130c'});c.restore();
  c.lineWidth=.02;c.strokeStyle='#150b08';c.beginPath();c.arc(.5,.5,.47,0,TAU);c.stroke();c.restore()}

/* ---------- les décors : un fragment de shader chacun. r la taille, t le temps, n le niveau (0 à 1), f la fin (0 à 1), s : 1 si l'image est au sol ---------- */
const TETE=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r;uniform float t,n,f,s;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*no(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
`;
const DECORS={
  /* la lave monte du bas de l'écran (au mur) ou gagne depuis les bords (au sol) ; à la fin elle refroidit en roche noire, fissures rougeoyantes */
  lave:{secours:['#2a0700','#ff5a0a'],glsl:`vec3 lave(vec2 p){vec2 q=p*2.3;vec2 w=vec2(fb(q+vec2(0.,t*.045)),fb(q+vec2(5.2,-t*.038)));float v=fb(q*1.15+w*1.8+vec2(t*.018,-t*.03)),v2=fb(q*.5+w*.8+vec2(-t*.02,t*.012));
  float ve=pow(clamp(1.-abs(v-.5)*6.,0.,1.),1.6),ma=smoothstep(.5,.62,v2+(v-.5)*.45+.05*n-.16*f),gr=fb(q*3.2-w*2.+vec2(t*.06,0.));
  float ch=max(ve*(.95-.5*f),ma*(.5+.75*gr)*(1.-.9*f));
  vec3 c=vec3(.055,.03,.026)*(.5+1.1*fb(q*7.+w*3.));c=mix(c,vec3(.42,.025,0.),smoothstep(.04,.3,ch));c=mix(c,vec3(1.,.3,.015),smoothstep(.26,.62,ch));c=mix(c,vec3(1.,.74,.26),smoothstep(.72,1.05,ch));
  return c;}
void main(){vec2 uv=gl_FragCoord.xy/r;float as=r.x/r.y;vec2 p=vec2(uv.x*as,uv.y);float d;
  if(s>.5)d=1.04-n*1.16+.06*(fb(p*4.+t*.12)-.5)-max(abs(uv.x-.5),abs(uv.y-.5))*2.;
  else d=uv.y-(n*1.14-.07+.022*sin(p.x*3.1+t*.8)+.05*(fb(vec2(p.x*1.6,t*.2))-.5));
  float la=smoothstep(0.,.05,n),de=smoothstep(.006,-.006,d),gl=exp(-max(d,0.)*4.2),mur=1.-step(.5,s);
  vec3 air=mix(vec3(.075,.062,.055)*(.45+.9*fb(p*6.)),vec3(.03,.012,.01)+vec3(.02,.008,.006)*fb(p*3.+t*.03),mur);
  air+=vec3(1.,.3,.03)*gl*.42*(1.-.85*f)*la;
  vec2 g=vec2(p.x*11.,p.y*6.-t*.5),id=floor(g),fr=fract(g)-.5;float rn=h(id);
  air+=vec3(1.,.62,.2)*step(.8,rn)*smoothstep(.09,0.,length(fr-vec2(sin(t*.9+rn*40.)*.22,(h(id+7.3)-.5)*.5)))*exp(-max(d,0.)*3.)*(1.-f)*mur*la;
  gl_FragColor=vec4(mix(air,lave(p),de)+vec3(1.,.55,.15)*exp(-abs(d)*34.)*.55*(1.-f)*la,1.);}`},
  /* une piste de danse : des nappes de lumière qui dérivent, des faisceaux qui balaient, les points d'une boule à facettes. Tout glisse, rien ne clignote. */
  disco:{secours:['#12051f','#5a1a6e'],glsl:`vec3 pal(float i){i=mod(i,5.);return i<1.?vec3(1.,.18,.6):i<2.?vec3(.15,.7,1.):i<3.?vec3(1.,.66,.12):i<4.?vec3(.55,.3,1.):vec3(.25,1.,.55);}
void main(){vec2 uv=gl_FragCoord.xy/r;float as=r.x/r.y;vec2 p=vec2((uv.x-.5)*as,uv.y-.5);vec3 c=vec3(.028,.012,.05)+vec3(.05,.01,.07)*(1.-uv.y);
  for(int i=0;i<6;i++){float k=float(i);vec2 o=vec2(sin(t*(.19+.03*k)+k*2.1)*as*.42,cos(t*(.15+.024*k)+k*1.3)*.36);float d=length((p-o)*vec2(1.,1.3));c+=pal(k)*exp(-d*d*6.5)*.4*n;}
  for(int i=0;i<5;i++){float k=float(i);vec2 d=p-vec2((k-2.)*as*.22,.56);float w=abs(atan(d.x,-d.y)-sin(t*(.3+.045*k)+k*1.9)*.55);c+=pal(k+2.)*smoothstep(.1,0.,w)*.2*smoothstep(1.4,.05,length(d))*n;}
  vec2 g=mat2(.921,-.389,.389,.921)*p*8.+vec2(t*.2,t*.07),id=floor(g),fr=fract(g)-.5;float rn=h(id);
  c+=vec3(1.,.96,.88)*step(.5,rn)*smoothstep(.1,.02,length(fr-(vec2(h(id+1.3),h(id+2.7))-.5)*.5))*.5*n*(.65+.35*sin(t*.7+rn*20.));
  c*=.82+.36*fb(p*2.2+t*.04);c=mix(c,c*.5+vec3(.5,.42,.3)*.22,f*.7);
  gl_FragColor=vec4(c*smoothstep(1.7,.5,length(vec2(p.x/as,p.y)*2.)),1.);}`},
  /* la nuit : une lune, de la brume qui passe, quelques étoiles ; à la fin, le jour se lève */
  nuit:{secours:['#03061a','#0c1c4a'],glsl:`void main(){vec2 uv=gl_FragCoord.xy/r;float as=r.x/r.y;vec2 p=vec2(uv.x*as,uv.y);vec3 c=mix(vec3(.01,.016,.05),vec3(.028,.055,.15),uv.y);
  float d=length(p-vec2(as*.86,.5));c+=vec3(.55,.66,.95)*(smoothstep(.075,.068,d)*.7+exp(-d*d*16.)*.3+exp(-d*4.)*.1);
  c+=vec3(.1,.14,.28)*smoothstep(.42,.8,fb(vec2(p.x*1.3-t*.025,p.y*3.2+t*.008)))*.5*(1.1-uv.y);
  vec2 g=p*24.,id=floor(g),fr=fract(g)-.5;float rn=h(id);
  c+=vec3(.8,.87,1.)*step(.9,rn)*smoothstep(.07,0.,length(fr-(vec2(h(id+.5),h(id+9.1))-.5)*.7))*(.55+.45*sin(t*.5+rn*30.))*smoothstep(.25,.75,uv.y);
  c=mix(c,c*1.5+vec3(.55,.26,.1)*(1.-uv.y)*(1.-uv.y),f);gl_FragColor=vec4(c*n,1.);}`}};
function decor(cv,nom,tel){const D=DECORS[nom]||DECORS.nuit,MAXI=tel?420:960;let gl=null,U=null,c2=null;
  try{gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'})}catch(e){}
  if(gl)try{const sh=(ty,src)=>{const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s},P=gl.createProgram();
    gl.attachShader(P,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,TETE+D.glsl));gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error('lien');
    gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    U={};for(const k of'rtnfs')U[k]=gl.getUniformLocation(P,k)}catch(e){console.warn('alertes : décor sans WebGL',e);gl=null}
  if(!gl){const k=document.createElement('canvas');k.className=cv.className;cv.replaceWith(k);cv=k;c2=cv.getContext('2d')}
  const taille=()=>{const W=cv.clientWidth||innerWidth,H=cv.clientHeight||innerHeight,k=Math.min(1,MAXI/Math.max(W,H));cv.width=Math.max(2,Math.round(W*k));cv.height=Math.max(2,Math.round(H*k));if(gl)gl.viewport(0,0,cv.width,cv.height)};taille();
  return{taille,gl:!!gl,dessine(t,n,f,sol){if(gl){gl.uniform2f(U.r,cv.width,cv.height);gl.uniform1f(U.t,t);gl.uniform1f(U.n,n);gl.uniform1f(U.f,f);gl.uniform1f(U.s,sol?1:0);gl.drawArrays(gl.TRIANGLES,0,3)}
    else{const g=c2.createLinearGradient(0,0,0,cv.height);g.addColorStop(0,D.secours[0]);g.addColorStop(1,D.secours[1]);c2.globalAlpha=1;c2.fillStyle='#000';c2.fillRect(0,0,cv.width,cv.height);c2.globalAlpha=borne(n*(1-.6*f)+.25,0,1);c2.fillStyle=g;c2.fillRect(0,0,cv.width,cv.height)}},
    ferme(){try{gl&&gl.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){}}}}

/* ---------- les sons : tout est fabriqué ici (Web Audio), aucun fichier ---------- */
let bruitT=null;const bruit=a=>{if(bruitT&&bruitT.sampleRate===a.sampleRate)return bruitT;const b=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return bruitT=b};
function note(a,out,type,f,t,d,v,{vers=0,att=.01}={}){const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(vers)o.frequency.exponentialRampToValueAtTime(vers,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.05)}
function souffle(a,out,t,d,v,{type='bandpass',f=2000,q=1,att=.01,tenue=0}={}){const s=a.createBufferSource(),fi=a.createBiquadFilter(),g=a.createGain();s.buffer=bruit(a);s.loop=true;fi.type=type;fi.frequency.value=f;fi.Q.value=q;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);if(tenue>0)g.gain.setValueAtTime(v,t+att+tenue);g.gain.exponentialRampToValueAtTime(.0006,t+d);s.connect(fi);fi.connect(g);g.connect(out);s.start(t,Math.random()*1.5);s.stop(t+d+.05)}
const SONS={
  /* une sirène qui monte et redescend : deux dents de scie à peine désaccordées, adoucies */
  sirene(a,out,t,d=2.8,v=.3){const g=a.createGain(),fi=a.createBiquadFilter(),l=a.createOscillator(),lg=a.createGain();fi.type='lowpass';fi.frequency.value=2400;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.12);g.gain.setValueAtTime(v,t+Math.max(.2,d-.35));g.gain.linearRampToValueAtTime(0,t+d);l.frequency.value=.72;lg.gain.value=230;l.connect(lg);
    for(const k of[1,1.006]){const o=a.createOscillator();o.type='sawtooth';o.frequency.value=740*k;lg.connect(o.frequency);o.connect(fi);o.start(t);o.stop(t+d+.05)}fi.connect(g);g.connect(out);l.start(t);l.stop(t+d+.05)},
  tic(a,out,t){note(a,out,'sine',190,t,.24,.55,{vers:70,att:.004});souffle(a,out,t,.05,.14,{type:'highpass',f:3000,att:.002})},
  boum(a,out,t){note(a,out,'sine',110,t,1.5,.85,{vers:32,att:.005});souffle(a,out,t,1,.4,{type:'lowpass',f:300,att:.005})},
  ding(a,out,t,f=1320){note(a,out,'sine',f,t,1.2,.22,{att:.004});note(a,out,'sine',f*2.76,t,.5,.07,{att:.004});note(a,out,'sine',f*5.4,t,.25,.03,{att:.004})},
  bulles(a,out,t,d=8){souffle(a,out,t,d,.6,{type:'lowpass',f:170,att:.6,tenue:Math.max(.1,d-1.4)});for(let x=t+.2;x<t+d-.3;x+=.12+Math.random()*.42){const f=140+Math.random()*260;note(a,out,'sine',f,x,.11,.16+Math.random()*.16,{vers:f*2.6,att:.012})}},
  vapeur(a,out,t){souffle(a,out,t,2.4,.26,{type:'highpass',f:2600,att:.05})},
  chut(a,out,t){souffle(a,out,t,1.6,.3,{f:3400,q:.7,att:.15,tenue:.55});souffle(a,out,t+.05,1.2,.12,{type:'highpass',f:6000,att:.2,tenue:.4})},
  accord(a,out,t){for(const[i,f]of[392,493.88,587.33,783.99].entries())note(a,out,'triangle',f,t+i*.07,1.8,.16,{att:.03})},
  applaud(a,out,t,d=3.5){const N=Math.round(d*36);for(let i=0;i<N;i++){const k=Math.random();souffle(a,out,t+k*k*d*.6+Math.random()*d*.4,.05+Math.random()*.05,.18+Math.random()*.34,{f:1100+Math.random()*1900,q:1.2,att:.002})}}};
/* la musique de l'alerte de danse, quand rien d'autre ne joue : une minute de house à 124, fabriquée temps par temps (rien n'est préparé plus d'une seconde à l'avance).
   deja : les secondes déjà passées, pour un écran qui arrive en cours de route */
function piste(a,out,t0,d,deja=0){const B=60/BPM,G=a.createGain(),K=a.createGain(),N=Math.floor(d/B+.01),ACC=[[220,261.63,329.63],[174.61,220,261.63],[196,261.63,329.63],[196,246.94,293.66]],BAS=[55,43.65,65.41,49];
  G.gain.value=.85;K.connect(G);G.connect(out);let k=Math.max(0,Math.ceil(deja/B)),tim=0,fini=false;
  const basse=(f,t,l)=>{const o=a.createOscillator(),fi=a.createBiquadFilter(),g=a.createGain();o.type='sawtooth';o.frequency.value=f;fi.type='lowpass';fi.frequency.setValueAtTime(f*7,t);fi.frequency.exponentialRampToValueAtTime(f*2.2,t+l);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.34,t+.012);g.gain.setValueAtTime(.34,t+l*.6);g.gain.linearRampToValueAtTime(0,t+l);o.connect(fi);fi.connect(g);g.connect(K);o.start(t);o.stop(t+l+.05)},
    accord=(F,t,l)=>{const fi=a.createBiquadFilter(),g=a.createGain();fi.type='lowpass';fi.frequency.setValueAtTime(2600,t);fi.frequency.exponentialRampToValueAtTime(700,t+l);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.085,t+.01);g.gain.exponentialRampToValueAtTime(.0006,t+l);
      for(const f of F)for(const dz of[-7,7]){const o=a.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dz;o.connect(fi);o.start(t);o.stop(t+l+.05)}fi.connect(g);g.connect(K)};
  const temps=i=>{const t=t0+i*B,q=i%4,m=Math.floor(i/4),ch=m%4,plein=i>=8;
    note(a,G,'sine',150,t,.28,.9,{vers:42,att:.003});souffle(a,G,t,.02,.18,{type:'highpass',f:4000,att:.001});
    /* la grosse caisse creuse la basse et les accords, comme dans un vrai morceau de club */
    K.gain.setValueAtTime(.3,t);K.gain.linearRampToValueAtTime(1,t+B*.62);
    souffle(a,G,t+B/2,.07,.15,{type:'highpass',f:7500,att:.002});
    if(i>=4&&(q===1||q===3))for(const dt of[0,.012,.026])souffle(a,G,t+dt,.17,.19,{f:1500,q:.9,att:.002});
    if(plein){souffle(a,G,t+B/4,.04,.05,{type:'highpass',f:9000,att:.002});souffle(a,G,t+3*B/4,.04,.05,{type:'highpass',f:9000,att:.002});
      basse(BAS[ch],t,B*.45);basse(BAS[ch]*2,t+B/2,B*.4);accord(ACC[ch],t+B/2,B*.42);if(q===0)accord(ACC[ch],t,B*.9)}
    if(i>=32&&m%16>=8)for(let j=0;j<4;j++)note(a,K,'triangle',ACC[ch][(i+j)%3]*(j===3?4:2),t+j*B/4,.17,.06,{att:.005});
    if(q===3&&m%8===7)for(let j=0;j<4;j++)souffle(a,G,t+j*B/4,.09,.09+j*.04,{f:1800,q:.8,att:.002})};
  const va=()=>{if(fini)return;const lim=a.currentTime+1.1;while(k<N&&t0+k*B<lim)temps(k++);if(k>=N){const t=t0+N*B;souffle(a,G,t,1.8,.22,{type:'highpass',f:5000,att:.004});note(a,G,'sine',110,t,1.2,.7,{vers:36,att:.004});return}tim=setTimeout(va,350)};va();
  return{stop(){fini=true;clearTimeout(tim);try{G.gain.cancelScheduledValues(a.currentTime);G.gain.setTargetAtTime(0,a.currentTime,.07)}catch(e){}}}}

/* ---------- le style ---------- */
function style(){if(document.getElementById('alerte-s'))return;const s=document.createElement('style');s.id='alerte-s';s.textContent=`@font-face{font-family:"Alerte Bricolage";font-weight:200 800;font-stretch:75% 100%;font-display:swap;src:url(${RACINE}jukebox/polices/bricolage.woff2) format("woff2")}
#alerte{--u:10px;position:fixed;inset:0;z-index:2147482000;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*1.4);padding:calc(var(--u)*2.4) calc(var(--u)*3) calc(var(--u)*2.2);overflow:hidden;color:#fff;
  font:700 calc(var(--u)*2.4)/1.2 "Alerte Bricolage",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-stretch:88%;text-align:center;opacity:0;transition:opacity .7s ease;pointer-events:none;user-select:none;-webkit-user-select:none}
#alerte.al-la{opacity:1}
#alerte *{box-sizing:border-box;margin:0;padding:0}
#alerte h1,#alerte p,#alerte small,#alerte em,#alerte b,#alerte button{font-family:inherit;font-style:normal;font-stretch:inherit;letter-spacing:normal;text-transform:none;text-shadow:none;color:inherit;background:none;border:0;max-width:none;text-align:inherit}
#alerte .al-fond{position:absolute;inset:0;width:100%;height:100%;display:block;background:#0a0607}
#alerte .al-voile{position:absolute;inset:0;background:radial-gradient(120% 95% at 50% 45%,#0000 45%,#000a 100%)}
#alerte .al-haut,#alerte .al-bas{position:relative;flex:none;max-width:min(100%,calc(var(--u)*90));padding:calc(var(--u)*1.5) calc(var(--u)*3.4) calc(var(--u)*1.8);border-radius:calc(var(--u)*2.6);background:#150b08eb;box-shadow:0 0 0 calc(var(--u)*.24) var(--c1),0 calc(var(--u)*1.2) calc(var(--u)*4) #000b}
#alerte .al-bas{display:none;transform:rotate(180deg)}
#alerte.al-sol .al-bas{display:block}
#alerte small{display:block;font-weight:800;opacity:1;font-size:calc(var(--u)*1.9);line-height:1.1;letter-spacing:.2em;text-transform:uppercase;color:var(--c1)}
#alerte h1{font-weight:800;font-size:calc(var(--u)*6);line-height:1;font-stretch:76%;text-wrap:balance;margin-top:.12em;color:#fff}
#alerte .al-long h1{font-size:calc(var(--u)*4.4);line-height:1.06}
#alerte p{font-weight:700;font-size:calc(var(--u)*2.8);line-height:1.15;color:var(--c2);margin-top:.35em;text-wrap:balance}
#alerte em{display:block;font-weight:700;font-size:calc(var(--u)*2.4);line-height:1.15;margin-top:.55em;color:#fff}
#alerte em b{font-weight:800;color:var(--c1)}
#alerte .al-bas em{display:none}
#alerte p:empty,#alerte small:empty,#alerte h1:empty,#alerte em:empty{display:none}
#alerte .al-milieu{position:relative;flex:1;min-height:0;width:100%;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center}
#alerte .al-gyro{position:absolute;left:50%;top:50%;width:calc(var(--u)*96);aspect-ratio:1;margin:calc(var(--u)*-48) 0 0 calc(var(--u)*-48);border-radius:50%;opacity:.4;will-change:transform;
  background:conic-gradient(from 0deg,#0000 0 25deg,var(--c1) 50deg,#0000 75deg 205deg,var(--c1) 230deg,#0000 255deg);filter:blur(calc(var(--u)*1.6));-webkit-mask:radial-gradient(circle,#000 6%,#0000 66%);mask:radial-gradient(circle,#000 6%,#0000 66%);animation:al-tourne 3.6s linear infinite}
#alerte .al-cri{position:relative;font-weight:800;font-size:calc(var(--u)*15);line-height:.9;font-stretch:75%;letter-spacing:.02em;text-transform:uppercase;text-shadow:0 0 calc(var(--u)*3) var(--c1),0 calc(var(--u)*.5) 0 #0009;animation:al-bat 2s ease-in-out infinite}
#alerte.al-calme .al-cri{text-transform:none;font-weight:600;letter-spacing:.03em}
#alerte.al-calme .al-gyro{animation-duration:8s;opacity:.28}
@keyframes al-tourne{to{transform:rotate(360deg)}}
@keyframes al-bat{50%{transform:scale(1.045)}}
#alerte .al-rond{position:relative;height:min(100%,calc(var(--u)*36));aspect-ratio:1;container-type:size}
#alerte .al-rond svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
#alerte .al-rond circle{fill:none;stroke-width:5}
#alerte .al-rond .al-f{stroke:#000b;fill:#120806c9}
#alerte .al-rond .al-v{stroke:var(--c1);stroke-linecap:round}
#alerte .al-rond b{position:absolute;inset:0;display:grid;place-items:center;font-weight:800;font-size:60cqmin;line-height:1;font-stretch:78%;font-variant-numeric:tabular-nums;text-shadow:0 0 .25em var(--c1)}
#alerte .al-rond.al-chrono{position:absolute;right:calc(var(--u)*3);top:calc(var(--u)*2.4);height:calc(var(--u)*13)}
#alerte .al-rond.al-chrono.al-c2{right:auto;top:auto;left:calc(var(--u)*3);bottom:calc(var(--u)*2.2);transform:rotate(180deg)}
#alerte .al-rond.al-chrono b{font-size:46cqmin}
#alerte[data-g=danse]:not(.al-tel) .al-haut,#alerte[data-g=danse]:not(.al-tel) .al-bas{max-width:min(calc(100% - var(--u)*34),calc(var(--u)*90))}
#alerte .al-danse{position:absolute;inset:0;width:100%;height:100%}
#alerte .al-pose{height:min(100%,calc(var(--u)*34));max-width:100%;aspect-ratio:1;filter:drop-shadow(0 calc(var(--u)*1) calc(var(--u)*2.4) #000a)}
#alerte .al-ferme{display:none}
#alerte[data-g=veille] .al-fond,#alerte[data-g=veille] .al-milieu{display:none}
#alerte[data-g=veille] .al-voile{background:#050a22;opacity:.4}
#alerte[data-g=veille] .al-haut,#alerte[data-g=veille] .al-bas{padding:calc(var(--u)*1) calc(var(--u)*3.2) calc(var(--u)*1.25);border-radius:999px}
#alerte[data-g=veille] .al-bas{margin-top:auto}
#alerte[data-g=veille] h1{font-size:calc(var(--u)*3.8)}
#alerte.al-tel{pointer-events:auto;padding-top:max(calc(var(--u)*2.4),env(safe-area-inset-top));padding-bottom:max(calc(var(--u)*2.2),env(safe-area-inset-bottom))}
#alerte.al-tel h1{font-size:calc(var(--u)*5.2)}
#alerte.al-tel .al-long h1{font-size:calc(var(--u)*3.8)}
#alerte.al-tel .al-cri{font-size:calc(var(--u)*10.5)}
#alerte.al-tel .al-rond.al-chrono{right:0;top:0;height:calc(var(--u)*9)}
#alerte.al-tel .al-ferme{display:block;position:relative;flex:none;min-height:48px;padding:0 28px;border-radius:999px;border:1px solid #fff6;background:#0008;color:#fff;font:inherit;font-size:16px;touch-action:manipulation}
#alerte.al-tel[data-g=veille]{pointer-events:none}
#alerte.al-tel[data-g=veille] .al-voile,#alerte.al-tel[data-g=veille] .al-ferme{display:none}
#alerte.al-tel[data-g=veille] h1{font-size:calc(var(--u)*2.9)}
#alerte.al-tel[data-g=veille] small{font-size:calc(var(--u)*1.5)}
@media (prefers-reduced-motion:reduce){#alerte .al-gyro,#alerte .al-cri{animation:none}}`;document.head.append(s)}

/* ---------- le déroulé d'une alerte ---------- */
let R=null;const finis=new Set(),fermes=new Set();
const temps=()=>R?(performance.now()-R.t0)/1000:0;
const garde=()=>{try{sessionStorage.setItem('al_finis',JSON.stringify([[...finis].slice(-30),[...fermes].slice(-30)]))}catch(e){}};
try{const[a,b]=JSON.parse(sessionStorage.getItem('al_finis'))||[];for(const n of a||[])finis.add(String(n));for(const n of b||[])fermes.add(String(n))}catch(e){}
function taille(){if(!R)return;const W=innerWidth,H=innerHeight;R.el.style.setProperty('--u',(R.mode==='tel'?Math.min(W,H*.7)/41:Math.min(W,H*1.9)/100).toFixed(2)+'px');if(R.decor)R.decor.taille();if(R.vue&&R.vue.taille)R.vue.taille()}
addEventListener('resize',taille);
function texte(petit,titre,p,plus){if(!R)return;for(const z of R.el.querySelectorAll('.al-haut,.al-bas')){z.classList.toggle('al-long',String(titre||'').length>30);z.children[0].textContent=petit||'';z.children[1].textContent=titre||'';z.children[2].textContent=p||'';z.children[3].replaceChildren(...(plus?[Object.assign(document.createElement('b'),{textContent:plus[0]}),' '+plus[1]]:[]))}
  try{R.el.querySelector('.al-haut').animate([{opacity:.25,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'})}catch(e){}}
const vibre=m=>{if(R&&R.mode==='tel')try{navigator.vibrate&&navigator.vibrate(m)}catch(e){}};
function rond(chrono){const d=document.createElement('div');d.className='al-rond'+(chrono?' al-chrono':'');d.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="al-f" cx="50" cy="50" r="44"/><circle class="al-v" cx="50" cy="50" r="44" stroke-dasharray="276.46"/></svg><b></b>';
  const v=d.querySelector('.al-v'),b=d.querySelector('b');let vu='';return{d,met(k,n,saute){v.style.strokeDashoffset=(276.46*(1-borne(k,0,1))).toFixed(1);n=String(n);if(n===vu)return;vu=n;b.textContent=n;
    if(saute)try{b.animate([{transform:'scale(1.3)',opacity:.45},{transform:'scale(1)',opacity:1}],{duration:380,easing:'cubic-bezier(.2,.9,.3,1)'})}catch(e){}}}}
function toile(cl,M){const cv=document.createElement('canvas');cv.className=cl;M.append(cv);let lw=0,lh=0;const taille=()=>{lw=cv.clientWidth;lh=cv.clientHeight;const k=Math.min(2,devicePixelRatio||1,1800/Math.max(1,lw));cv.width=Math.max(2,Math.round(lw*k));cv.height=Math.max(2,Math.round(lh*k))};taille();
  /* le panneau du haut change de hauteur avec son texte : la toile se remesure */
  return{cv,taille,suit(){if(cv.clientWidth!==lw||cv.clientHeight!==lh)taille()}}}

/* l'entrée dans une étape : les textes du haut, ce qu'on voit au milieu, les sons. ret : le retard, pour un écran qui prend l'alerte en route */
function entre(i,tard=.8){const e=R.E[i],ret=Math.max(0,temps()-e.t),A=R.A,M=R.el.querySelector('.al-milieu');let a=R.ac&&R.ac.state==='running'?R.ac:null;R.i=i;R.el.dataset.g=e.g;M.replaceChildren();R.vue=null;for(const t of R.tims)clearTimeout(t);R.tims=[];for(const x of R.plus)x.remove();R.plus=[];
  const son=(nom,q,...arg)=>{if(a&&SONS[nom]&&q>=ret-tard)try{SONS[nom](a,R.bus,a.currentTime+.06+Math.max(0,q-ret),...arg)}catch(x){}};
  if(a)for(const[nom,q,...arg]of e.son||[]){if(nom==='bulles'&&q<ret)son(nom,ret,Math.max(.5,arg[0]-(ret-q)));else son(nom,q,...arg)}
  if(e.g==='annonce'){texte(e.petit||(A.calme?'Alerte':'Alerte !'),e.titre||A.nom,e.texte||A.regle);const g=document.createElement('i'),b=document.createElement('b');g.className='al-gyro';b.className='al-cri';b.textContent=A.cri||'Alerte !';M.append(g,b);if(ret<1)vibre([220,120,220,120,420])}
  else if(e.g==='compte'||e.g==='tenir'){texte(e.petit,e.titre,e.texte);const r=rond(),N=Math.round(e.d);M.append(r.d);
    if(e.g==='compte'){for(let k=0;k<N;k++){son('tic',k);if(k>=ret)R.tims.push(setTimeout(()=>vibre(70),(k-ret)*1000))}son('boum',N);R.tims.push(setTimeout(()=>vibre([400]),Math.max(0,N-ret)*1000))}
    R.vue={image(q){const reste=Math.max(0,e.d-q);r.met(reste/e.d,e.g==='compte'?Math.max(1,Math.ceil(reste)):Math.ceil(reste),e.g==='compte')}}}
  else if(e.g==='danse'){const T=toile('al-danse',M),RO=[rond(true)],NP=e.pas.length;let vu=-1;if(R.mode==='tel')M.append(RO[0].d);else{R.el.append(RO[0].d);if(R.mode==='sol'){RO.push(rond(true));RO[1].d.classList.add('al-c2');R.el.append(RO[1].d)}R.plus.push(...RO.map(r=>r.d))}
    if(a&&R.opt.zik&&R.opt.zik()){R.zik=piste(a,R.bus,a.currentTime+.06-ret,e.d,ret);if(R.opt.surZik)R.opt.surZik(BPM)}
    for(let k=1;k<NP;k++)son('ding',k*e.dp,1568);for(let k=5;k>=1;k--)son('tic',e.d-k);
    R.vue={taille:T.taille,image(q){const k=borne(Math.floor(q/e.dp),0,NP-1),pas=e.pas[k];if(k!==vu){vu=k;texte('Danse '+(k+1)+' sur '+NP,pas.n,pas.t,['Assis ?',pas.a]);vibre(120)}
      T.suit();dessineDanse(T.cv,pas,q*BPM/60,(R.p.s|0)%7);const reste=Math.max(0,e.d-q);for(const r of RO)r.met(reste/e.d,Math.ceil(reste),reste<=5)}}}
  else if(e.g==='veille'){const L=e.mots||[A.nom];let vu=-1;R.vue={calme:1,image(q){const k=Math.floor(q/12)%L.length;if(k!==vu){vu=k;texte(A.nom,L[k],'')}}};vibre(80)}
  else if(e.g==='gage'){texte(e.qui+' Ton gage :',e.gage[0],e.apres);const T=toile('al-pose',M);dessinePose(T.cv,e.gage[1],A);R.vue={taille(){T.taille();dessinePose(T.cv,e.gage[1],A)},image(){}};if(R.zik){R.zik.stop();R.zik=null}vibre([300,120,300])}
  else texte(e.petit,e.titre,e.texte);
  if(R.opt.surEtape)try{R.opt.surEtape(e,i,i===R.E.length-1)}catch(x){console.warn(x)}}
/* où en est-on ? L'heure seule décide : un écran en retard ou une page restée cachée retombent sur la bonne étape */
function avance(){if(!R)return;const t=temps();if(t>=R.total)return termine(false);let i=0;while(i<R.E.length-1&&t>=R.E[i+1].t)i++;
  /* au tout début, l'écran prépare son décor (un shader à compiler, parfois une demi-seconde sur un vrai PC) : la sirène de l'annonce part quand même */
  if(i!==R.i)entre(i,i===0&&R.neuf?2.5:undefined);
  const calme=R.vue&&R.vue.calme;if(calme&&R.vue)R.vue.image(t-R.E[i].t);if(!calme&&!R.raf)R.raf=requestAnimationFrame(image)}
function image(){if(!R)return;R.raf=0;const t=temps(),e=R.E[R.i];if(!e||(R.vue&&R.vue.calme))return;const q=t-e.t,val=(v,d)=>v?mel(v[0],v[1],doux(borne(q/(v[2]||e.d),0,1))):d;
  R.dn=val(e.n,R.dn);R.df=val(e.f,0);R.decor.dessine(t,R.dn,R.df,R.mode==='sol');if(R.vue)R.vue.image(q);R.raf=requestAnimationFrame(image)}
function montre(id,n,p,opt={}){const A=LISTE[id];n=String(n||'');if(!A||!n||finis.has(n)||!document.body)return null;if(R){if(R.n===n){regle(n,p);return cours()}coupe(R.n)}
  const P=plan(id,p),dep=Math.max(0,+opt.depuis||0);if(!P||dep/1000>P.total-1)return null;style();
  const el=document.createElement('div');el.id='alerte';el.className='al-'+(opt.mode||'mur')+(A.calme?' al-calme':'');el.setAttribute('role','alert');el.style.setProperty('--c1',A.c[0]);el.style.setProperty('--c2',A.c[1]);
  el.innerHTML='<canvas class="al-fond"></canvas><div class="al-voile"></div><header class="al-haut"><small></small><h1></h1><p></p><em></em></header><div class="al-milieu"></div><footer class="al-bas" aria-hidden="true"><small></small><h1></h1><p></p><em></em></footer><button type="button" class="al-ferme">Fermer</button>';
  document.body.append(el);R={id,n,p:{...p},A,E:P.E,total:P.total,t0:performance.now()-dep,neuf:dep<1000,i:-1,opt,mode:opt.mode||'mur',el,tims:[],plus:[],dn:0,df:0,raf:0,zik:null,ac:opt.ac||null,bus:null};
  if(R.ac)try{const g=R.ac.createGain(),c=R.ac.createDynamicsCompressor();g.gain.value=.9;c.threshold.value=-12;c.ratio.value=8;g.connect(c);c.connect(R.ac.destination);R.bus=g}catch(e){R.ac=null}
  /* le son de cet écran s'éveille à peine (contexte audio tout neuf) : dès qu'il est là, l'annonce reprend avec sa sirène */
  if(R.ac&&R.ac.state!=='running'){const ac=R.ac,r=R,f=()=>{if(ac.state!=='running')return;ac.removeEventListener('statechange',f);if(R===r&&R.i===0&&temps()<2.5)entre(0,3)};ac.addEventListener('statechange',f);try{ac.resume().catch(()=>{})}catch(e){}}
  el.querySelector('.al-ferme').onclick=()=>{fermes.add(n);garde();coupe(n,true)};
  taille();R.decor=decor(el.querySelector('.al-fond'),A.decor,R.mode==='tel');el.offsetWidth;el.classList.add('al-la');R.h=setInterval(avance,100);avance();return cours()}
/* les paramètres changent en cours de route (l'hôte abrège) : le déroulé est recalculé, l'heure de départ reste */
function regle(n,p){if(!R||R.n!==n||!p||JSON.stringify(p)===JSON.stringify(R.p))return;const P=plan(R.id,p);if(!P)return;R.p={...p};R.E=P.E;R.total=P.total;const i=R.i;R.i=-2;
  let j=0;const t=temps();while(j<R.E.length-1&&t>=R.E[j+1].t)j++;if(j===i)R.i=i;avance()}
function abrege(n){if(!R||(n&&R.n!==n))return null;const t=temps(),e=R.E[R.i];if(!e||!e.regle)return null;const p={...R.p,[e.regle]:Math.max(1,Math.ceil((t-e.t+.35)*10)/10)};regle(R.n,p);return p}
function termine(brusque,muet){if(!R)return;const r=R;R=null;finis.add(r.n);garde();clearInterval(r.h);cancelAnimationFrame(r.raf);for(const t of r.tims)clearTimeout(t);if(r.zik)r.zik.stop();
  if(r.bus)try{r.bus.gain.setTargetAtTime(0,r.ac.currentTime,brusque?.08:.5)}catch(e){}
  r.el.classList.remove('al-la');setTimeout(()=>{r.decor.ferme();r.el.remove()},750);if(!muet&&r.opt.surFin)try{r.opt.surFin(r.n,!!brusque)}catch(e){console.warn(e)}}
function coupe(n,ferme){if(R&&(!n||R.n===n)){if(ferme)finis.delete(R.n);termine(true,false)}else if(n){finis.add(String(n));garde()}}
/* un autre écran en est plus loin que nous (un message arrivé en retard nous a fait partir en retard) : on le rejoint. Jamais en arrière :
   le retard d'un message ne peut que faire croire qu'on est en avance. */
function cale(n,ms){if(!R||R.n!==n||!(ms-temps()*1000>800)||ms/1000>R.total)return false;R.t0=performance.now()-ms;avance();return true}
function cours(){if(!R)return null;const t=temps(),e=R.E[Math.max(0,R.i)];return{id:R.id,n:R.n,p:R.p,t,total:R.total,g:e?e.g:'',reste:Math.max(0,R.total-t),abrege:!!(e&&e.regle)}}

/* ---------- sur un téléphone : l'écran annonce l'alerte toutes les trois secondes (…/a/alerte, lib/applis.js) ---------- */
function recoit(o){if(!o||typeof o!=='object'||typeof o.n!=='string'||o.n.length>20)return;if(Math.abs(Date.now()-(+o.q||0))>600e3)return;
  if(o.x){if(R&&R.n===o.n)termine(true,true);finis.add(o.n);garde();return}
  if(finis.has(o.n)||fermes.has(o.n)||!LISTE[o.i]||!o.p||typeof o.p!=='object')return;const d=Math.max(0,+o.d||0);
  if(R&&R.n===o.n){regle(o.n,o.p);cale(o.n,d);return}
  montre(o.i,o.n,o.p,{mode:'tel',depuis:d})}

window.ALERTES={LISTE,GAGES,PAS,POSES,BPM,tire,duree,plan,montre,regle,abrege,cale,coupe,recoit,get cours(){return cours()},
  /* pour les bancs : une pose, un pas, un son */
  outils:{pantin,dessinePose,dessineDanse,posePas,SONS,piste,decor}};
})();
