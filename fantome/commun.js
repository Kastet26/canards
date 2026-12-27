/* Le fantôme de la maison : ce que partagent les écrans et les téléphones.
   Les pièces (une par écran de la maison), les cinq fantômes de la nuit et leurs manies, les runes qui barrent les passages, les gages.
   Les cachettes de chaque pièce viennent de img/pieces.js, écrit avec les images (outils/finition.py). */
window.FANTOME=(()=>{
const GEO=window.FANTOME_GEO||{};
/* n : le nom ; o : sur l'onglet du téléphone ; vers, dans, de : pour les phrases ; c : sa couleur (cartouche de l'écran, onglet du téléphone) ; lune, feu : teinte de ses lumières */
const PIECES={
  salon:{o:'Salon',lune:[.31,.46,.92],feu:[.82,.37,.1],n:'Le salon',vers:'vers le salon',dans:'dans le salon',de:'du salon',c:'#f0a63c'},
  biblio:{o:'Bibliothèque',lune:[.36,.5,.86],feu:[.84,.5,.2],n:'La bibliothèque',vers:'vers la bibliothèque',dans:'dans la bibliothèque',de:'de la bibliothèque',c:'#5aa7ff'},
  chambre:{o:'Chambre',lune:[.4,.42,.9],feu:[.86,.44,.16],n:'La chambre',vers:'vers la chambre',dans:'dans la chambre',de:'de la chambre',c:'#cf7be6'},
  cave:{o:'Cave',lune:[.3,.5,.8],feu:[.85,.42,.12],n:'La cave',vers:'vers la cave',dans:'dans la cave',de:'de la cave',c:'#5fd491'}};
const ORDRE=['salon','biblio','chambre','cave'].filter(k=>GEO[k]),MURS=ORDRE.filter(k=>k!=='cave');

/* Les fantômes, du plus maladroit au plus retors.
   c : couleur ; t : taille ; sauts : cachettes visitées avant de se cacher pour de bon ; vit : vitesse de vol ; voyage : chance de changer d'écran à chaque saut ;
   cache : secondes passées dans une cachette avant de repartir ; per : secondes entre deux signes ; force : netteté des signes ; yeux : chance que ses yeux brillent ;
   leurre : chance qu'un autre meuble tremble pour rien ; voile : ce qu'on voit de lui en vol (1 = bien net) ; noir : il éteint la pièce ;
   vig : résistance à l'aspiration ; fuite : secondes d'aspiration avant qu'il tente de fuir ; runes : nombre de runes proposées ; tRune : secondes pour répondre. */
const SPECTRES=[
  {n:'Le Petit Farceur',d:'Il glousse dès qu’il se cache. Tendez l’oreille !',c:[.5,1,.86],t:.8,sauts:[1,2],vit:.72,voyage:.4,cache:26,per:[2.4,3.8],force:1,yeux:1,leurre:0,voile:1,noir:0,vig:.85,fuite:[10,13],runes:3,tRune:8},
  {n:'La Dame blanche',d:'Elle passe d’un écran à l’autre sans prévenir.',c:[.8,.86,1],t:1,sauts:[2,3],vit:1,voyage:.75,cache:22,per:[3.2,5],force:.85,yeux:.8,leurre:0,voile:1,noir:0,vig:1,fuite:[7.5,10],runes:4,tRune:7},
  {n:'Le Majordome',d:'Il fait trembler d’autres meubles pour vous tromper.',c:[.66,1,.5],t:1.05,sauts:[2,4],vit:1.1,voyage:.5,cache:20,per:[3.2,5.2],force:.8,yeux:.55,leurre:.6,voile:1,noir:0,vig:1.1,fuite:[7,9.5],runes:4,tRune:6.5},
  {n:'Le Courant d’air',d:'Si rapide qu’on le devine à peine. Ne clignez pas des yeux.',c:[.55,.78,1],t:.9,sauts:[3,5],vit:1.7,voyage:.6,cache:18,per:[3.6,5.6],force:.7,yeux:.5,leurre:.25,voile:.5,noir:0,vig:1.1,fuite:[6,8.5],runes:4,tRune:6},
  {n:'Le Maître des lieux',d:'Il souffle les bougies et voile la lune. Seuls les éclairs le trahissent.',c:[1,.4,.26],t:1.25,sauts:[3,5],vit:1.25,voyage:.65,cache:20,per:[3.4,5.2],force:.8,yeux:.7,leurre:.4,voile:.85,noir:.8,vig:1.35,fuite:[6,8],runes:4,tRune:6}];

/* Les runes : des tracés dans un carré de 100 (trait seul, bouts ronds) */
const RUNES=[
  'M50 14a36 36 0 1 0 .01 0M50 4V96M30 50H70',
  'M50 8L92 86H8ZM40 60a10 10 0 1 0 20 0a10 10 0 1 0 -20 0',
  'M64 10A41 41 0 1 0 64 90A31 31 0 1 1 64 10Z',
  'M70 8L30 44H68L28 92',
  'M18 12H82L18 88H82Z',
  'M50 94V8M50 8L24 34M50 8L76 34M50 42L28 64M50 42L72 64',
  'M50 6L94 50L50 94L6 50ZM50 30V70M30 50H70',
  'M6 50Q50 4 94 50Q50 96 6 50ZM38 50a12 12 0 1 0 24 0a12 12 0 1 0 -24 0',
  'M50 8a17 17 0 1 0 .01 0M50 42V94M50 72H72M50 90H66',
  'M12 30Q31 6 50 30T88 30M12 54Q31 30 50 54T88 54M12 78Q31 54 50 78T88 78'];

/* [émoji, gage] : {n} est celui ou celle qui a fait le plus de bourdes pendant la chasse (fausses pistes, mauvaises runes, surchauffes) */
const GAGES=[
  ['👻','{n} se promène sous un drap imaginaire et fait « Hou ! » à trois invités.'],
  ['🦉','{n} hulule comme une chouette chaque fois que quelqu’un prononce son prénom, jusqu’au prochain jeu.'],
  ['🕯️','{n} raconte une histoire qui fait peur en trente secondes, à voix basse, téléphone sous le menton.'],
  ['🚪','{n} sort de la pièce et revient en grinçant comme une vieille porte.'],
  ['⛓️','{n} traîne des chaînes imaginaires jusqu’à la cuisine et rapporte à boire à quelqu’un.'],
  ['🧛','{n} parle comme un comte de Transylvanie jusqu’à la prochaine chasse.'],
  ['🎭','{n} joue le reflet d’un autre invité pendant trente secondes : mêmes gestes, mêmes grimaces.'],
  ['🎹','{n} mime l’organiste fou sur un piano imaginaire, rire démoniaque compris.'],
  ['🧟','{n} fait le tour de la pièce en zombie et « contamine » deux invités, qui se joignent à la marche.'],
  ['😱','{n} pousse son plus beau cri de film d’horreur. Les autres notent sur dix.'],
  ['🕸️','{n} fait la statue hantée, sans bouger d’un cil, jusqu’à ce que quelqu’un lui arrache un rire.'],
  ['🦇','{n} bat des ailes comme une chauve-souris à chaque porte franchie, jusqu’au prochain jeu.'],
  ['🔮','{n} lit l’avenir dans la main de la personne à sa droite : trois prédictions très précises pour l’année qui vient.'],
  ['🎩','{n} joue le majordome du manoir : courbette et « Le dîner est servi » pour le prochain verre de chacun.'],
  ['🌕','{n} hurle à la lune, à la fenêtre ou sous la lampe la plus proche.'],
  ['💀','{n} mime sa propre apparition en fantôme, au ralenti, bruitages compris.']];
/* quand la maison est perdue : un gage pour tout le monde */
const GAGES_TOUS=[
  ['👻','Tout le monde se fige : la première personne qui bouge fait « Hou ! » à toute la pièce.'],
  ['🕯️','Lumière éteinte une minute : tout le monde chuchote, et qui parle fort a perdu.'],
  ['🧟','Marche des zombies : un tour de la pièce, tous ensemble, bras tendus.'],
  ['🦉','Concert de chouettes : chacun son hululement, du plus grave au plus aigu.'],
  ['😱','Le cri de minuit : à trois, tout le monde pousse son plus beau cri de frayeur.']];

const min=t=>t?t[0].toLowerCase()+t.slice(1):'';     // « L’horloge » → « l’horloge »

/* Le vol du fantôme : une suite d'étapes [instant, pièce, x, y, m] (m = 1 : à cette étape il est DANS un meuble, donc invisible).
   Tous les écrans calculent la même position à partir de l'heure de l'écran principal : aucun n'a besoin de recevoir chaque image.
   D'une pièce à l'autre, il sort par un côté de l'image et entre dans l'autre pièce par le côté d'en face.
   Rend {r, x, y, a (opacité), k (taille), vx, vy} ou null. */
const lis=k=>k<=0?0:k>=1?1:k*k*(3-2*k),h01=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
function point(W,T){const n=W.length;if(!n)return null;const D=W[n-1];
  if(T<=W[0][0])return{r:W[0][1],x:W[0][2],y:W[0][3],a:W[0][4]?0:1};
  if(T>=D[0])return{r:D[1],x:D[2],y:D[3],a:D[4]?0:1};
  let i=0;while(i<n-2&&T>=W[i+1][0])i++;const A=W[i],B=W[i+1],k=(T-A[0])/Math.max(.001,B[0]-A[0]),e=lis(k),h=h01(A[0]*3.7);
  let r=A[1],x,y,a=1;
  if(A[1]===B[1]){const dx=B[2]-A[2],dy=B[3]-A[3],b=Math.sin(Math.PI*e)*(h<.5?-1:1)*.22;x=A[2]+dx*e-dy*b*.6;y=A[3]+dy*e+dx*b*.35-Math.sin(Math.PI*e)*.05*Math.min(1,Math.hypot(dx,dy)*4)}
  else{const s=h<.5?-1:1,xs=s>0?1.25:-.25,ym=(A[3]+B[3])*.3+.12;
    if(e<.5){const q=e*2;x=A[2]+(xs-A[2])*q*q;y=A[3]+(ym-A[3])*lis(q)}
    else{const q=(e-.5)*2,xe=1-xs;r=B[1];x=xe+(B[2]-xe)*(1-(1-q)*(1-q));y=ym+(B[3]-ym)*lis(q)}}
  if(A[4])a*=lis(k/.3);if(B[4])a*=lis((1-k)/.3);if(A[4]&&B[4]&&A[1]===B[1]&&Math.hypot(B[2]-A[2],B[3]-A[3])<.01)a=0;
  return{r,x,y,a}}
function vol(W,T){if(!W||!W.length)return null;const p=point(W,T),q=point(W,T+.06),m=q.r===p.r;p.vx=m?(q.x-p.x)/.06:0;p.vy=m?(q.y-p.y)/.06:0;p.k=.45+.55*p.a;return p}

return{GEO,PIECES,ORDRE,MURS,SPECTRES,RUNES,GAGES,GAGES_TOUS,min,vol,lis,
  objets:k=>GEO[k]?GEO[k].o:[],
  /* nombre de bonnes runes qu'il faut pour barrer un passage, selon le nombre de chasseurs */
  besoin:n=>n<=2?1:n<=5?2:3};
})();
