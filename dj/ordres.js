/* Le DJ fou : les ordres secrets et les manches, partagés par l'écran et les téléphones.
   Un ordre : [pictogramme, titre, consigne, genre, motif].
   Genres : coup (un geste net sur le temps), saut (décoller puis retomber sur le temps), tour (tourner sur soi-même),
   fige (ne plus bouger), lent (bouger sans s'arrêter, mais au ralenti).
   Motif : les quatre temps de la mesure, 1 = on frappe, 0 = on ne bouge pas. Pour « tour », le nombre de temps d'un tour complet. */
const ORDRES=[
  ['🔨','Le marteau-piqueur','Donne un coup vers le bas à chaque temps.','coup','1111'],
  ['🥊','Le boxeur','Un direct dans le vide à chaque temps.','coup','1111'],
  ['🐔','La poule paniquée','Un coup d’aile à chaque temps.','coup','1111'],
  ['🍹','Le barman pressé','Un coup de shaker à chaque temps.','coup','1111'],
  ['🚗','L’essuie-glace','Bras levé : gauche, droite, un côté par temps.','coup','1111'],
  ['🕯️','Le briquet du concert','Balance le bras en l’air, un côté par temps.','coup','1111'],
  ['🦍','Le gorille','Frappe-toi le torse à chaque temps.','coup','1111'],
  ['🚣','Le rameur','Tire sur la rame à chaque temps.','coup','1111'],
  ['🎼','Le chef d’orchestre','Un grand coup de baguette, un temps sur deux.','coup','1010'],
  ['🎾','La finale de tennis','Une raquette imaginaire : frappe un temps sur deux.','coup','1010'],
  ['🪓','Le bûcheron','Un coup de hache, un temps sur deux.','coup','1010'],
  ['🤠','Le cow-boy au lasso','Lance ton lasso, un temps sur deux.','coup','1010'],
  ['🥁','Le tam-tam','Trois coups, puis un temps sans bouger.','coup','1110'],
  ['🚪','Le voisin du dessous','Toc, toc, toc… et silence. Tu tapes au plafond.','coup','1110'],
  ['🏓','Le ping-pong','Deux coups, puis deux temps sans bouger.','coup','1100'],
  ['📸','Le paparazzi','Deux photos bras tendu, puis deux temps sans bouger.','coup','1100'],
  ['🎣','Le pêcheur','Lance ta ligne sur le 1, puis attends sans bouger.','coup','1000'],
  ['👑','La révérence','Une révérence sur le 1, puis reste noble et immobile.','coup','1000'],
  ['🦘','Le kangourou','Un saut, un temps sur deux.','saut','1010'],
  ['🐸','La grenouille','Accroupis-toi et saute, un temps sur deux.','saut','1010'],
  ['🍿','Le pop-corn','Deux petits sauts, puis deux temps sans bouger.','saut','1100'],
  ['🚀','La fusée','Un grand saut sur le 1, puis attends sans bouger.','saut','1000'],
  ['🌀','La toupie','Tourne sur toi-même : un tour en quatre temps.','tour',4],
  ['🚨','Le gyrophare','Tourne sans t’arrêter : un tour en quatre temps.','tour',4],
  ['🩰','La boîte à musique','Bras en couronne, tourne : un tour en huit temps.','tour',8],
  ['🗿','La statue','Ne bouge plus du tout, même si on te fait rire.','fige',''],
  ['🦩','Le flamant rose','Sur une jambe, sans bouger.','fige',''],
  ['🛍️','Le mannequin de vitrine','Prends la pose et ne bouge plus.','fige',''],
  ['🥶','Congelé sur place','Arrête-toi au milieu d’un pas et reste gelé.','fige',''],
  ['👨‍🚀','L’astronaute','Marche sur la Lune, au ralenti, sans t’arrêter.','lent',''],
  ['🐢','Le ralenti du but','Fête ton but au ralenti, sans t’arrêter.','lent',''],
  ['🧘','Le maître de tai-chi','Grands gestes très lents, sans t’arrêter.','lent',''],
  ['🧟','Le zombie fatigué','Avance les bras devant, très lentement.','lent','']];
/* l'échauffement : le même geste pour tous, pour caler chaque téléphone sur la musique */
const ESSAI=['🎧','L’échauffement','Secoue ton téléphone d’un coup sec à chaque temps.','coup','1111'];
/* s : temps joués par ordre (plusieurs = le DJ change l'ordre en route) */
const MANCHES=[
  {nom:'Échauffement',txt:'Tous ensemble : un coup sec de téléphone à chaque temps.',bpm:100,style:0,s:[16],essai:1},
  {nom:'Chacun son ordre',txt:'Regarde ton téléphone, garde le secret, et tiens le rythme.',bpm:104,style:1,s:[16]},
  {nom:'Les duos secrets',txt:'Quelqu’un a le même ordre que toi. Vos scores sont liés !',bpm:108,style:2,s:[16],duo:1},
  {nom:'Le DJ change d’avis',txt:'Au scratch, regarde vite ton téléphone : ton ordre change.',bpm:112,style:3,s:[16,16]},
  {nom:'Tous le même ordre',txt:'Cette fois, tout le monde fait pareil. Qui tient le mieux ?',bpm:116,style:1,s:[16],meme:1},
  {nom:'Le grand final',txt:'Trois ordres à la suite, et les points comptent double.',bpm:122,style:4,s:[16,16,16],x2:1}];
const PAUSE=8;/* temps laissés pour lire l'ordre suivant pendant un changement */
/* note d'une suite de temps jugés : 3 parfait, 2 bien, 1 presque, 0 raté, x geste pendant un silence */
function note(q){let n=0,s=0,x=0;for(const k of q){if(k==='3'){n++;s+=1}else if(k==='2'){n++;s+=.78}else if(k==='1'){n++;s+=.42}else if(k==='0')n++;else if(k==='x')x++}return n?Math.max(0,Math.min(1,(s-x*.5)/n)):0}
