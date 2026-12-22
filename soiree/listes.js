/* Jeux de soirée au sol : les listes (statues, styles de danse, gages, tableaux, démarches, questions).
   Chaque entrée a son pictogramme ; les statues et les danses ont en plus leur pose de mannequin. */
'use strict';
/* t = thème affiché, e = pictogramme, p = pose (voir POSE dans kit.js) */
const STATUES=[
 {t:'Un flamant rose qui dort sur une patte',e:'🦩',p:POSE(35,-115,35,-115,0,0,50,-130,-4,28)},
 {t:'Un super-héros qui décolle',e:'🦸',p:POSE(40,-120,172,0,6,0,28,-45,6,-6)},
 {t:'Un culturiste qui montre ses biceps',e:'💪',p:POSE(95,85,95,85,16,0,16,0,0,0)},
 {t:'Un robot tombé en panne',e:'🤖',p:POSE(78,-80,100,82,9,0,9,0,-8,24)},
 {t:'Un épouvantail dans son champ',e:'🌾',p:POSE(92,-85,92,-70,3,0,3,0,3,-24)},
 {t:'La statue de la Liberté',e:'🗽',p:POSE(30,-95,172,4,3,0,3,0,0,0)},
 {t:'Un karatéka prêt au combat',e:'🥋',p:POSE(92,0,45,-125,46,-46,46,-46,-5,0)},
 {t:'Une danseuse étoile',e:'🩰',p:POSE(150,45,150,45,2,0,72,0,-6,8)},
 {t:'Un surfeur sur la vague du siècle',e:'🏄',p:POSE(105,-12,82,14,44,-34,36,-52,10,-8)},
 {t:'Un zombie très bien élevé',e:'🧟',p:POSE(78,-35,96,-20,4,0,22,-16,-12,26)},
 {t:'Un chef d’orchestre au grand final',e:'🎼',p:POSE(85,35,140,-25,8,0,8,0,0,-10)},
 {t:'Un mannequin de vitrine',e:'🛍️',p:POSE(40,-120,62,62,4,0,-7,0,0,12)},
 {t:'Une rock star en plein solo de guitare',e:'🎸',p:POSE(82,25,32,-85,30,0,26,-32,-12,-18)},
 {t:'Un sumo avant le combat',e:'🤼',p:POSE(36,-14,36,-14,62,-62,62,-62,0,0)},
 {t:'Un soldat qui salue le drapeau',e:'🎖️',p:POSE(4,0,80,122,2,0,2,0,0,0)},
 {t:'Le champion qui lève les bras',e:'🏆',p:POSE(150,0,150,0,14,0,14,0,0,-6)},
 {t:'Une grenouille prête à sauter',e:'🐸',p:POSE(14,0,14,0,75,-140,75,-140,0,0)},
 {t:'Un gardien de but avant le penalty',e:'🧤',p:POSE(72,22,72,22,36,-26,36,-26,0,0)},
 {t:'La reine qui salue la foule',e:'👑',p:POSE(8,0,62,100,2,0,2,0,0,7)},
 {t:'Un cow-boy juste avant le duel',e:'🤠',p:POSE(34,-28,34,-28,20,0,20,0,0,0)},
 {t:'Un avion qui vire sur l’aile',e:'✈️',p:POSE(95,0,95,0,0,0,34,-18,16,-10)},
 {t:'Un archer qui vise la pomme',e:'🏹',p:POSE(90,0,95,150,16,0,16,0,0,-8)},
 {t:'Un touriste qui prend un selfie',e:'🤳',p:POSE(60,100,128,0,5,0,5,0,7,-12)},
 {t:'Un yogi dans la posture de l’arbre',e:'🧘',p:POSE(168,24,168,24,0,0,52,-132,0,0)},
 {t:'Le roi du disco',e:'🕺',p:POSE(40,-120,140,0,6,0,26,0,-7,6)},
 {t:'Un maître de kung-fu dans la posture de la grue',e:'🦢',p:POSE(120,-42,120,-42,0,0,58,-112,0,0)},
 {t:'Un haltérophile, la barre au-dessus de la tête',e:'🏋️',p:POSE(162,0,162,0,32,-32,32,-32,0,0)},
 {t:'Quelqu’un qui dort debout dans le métro',e:'😴',p:POSE(5,0,6,0,0,0,7,0,11,38)},
 {t:'Un pharaon dans son sarcophage',e:'🏺',p:POSE(28,-140,28,-140,1,0,1,0,0,0)},
 {t:'Un serveur avec son plateau',e:'🍽️',p:POSE(18,-38,92,88,2,0,2,0,0,5)},
 {t:'Un gorille qui garde son territoire',e:'🦍',p:POSE(68,-58,68,-58,34,-30,34,-30,0,-4)},
 {t:'Une étoile de mer',e:'⭐',p:POSE(125,0,125,0,30,0,30,0,0,0)},
 {t:'Un escrimeur en garde',e:'🤺',p:POSE(100,60,90,0,40,-30,28,0,6,0)},
 {t:'Un patineur artistique',e:'⛸️',p:POSE(100,10,80,-10,0,0,62,10,-10,6)},
 {t:'Un pingouin sur la banquise',e:'🐧',p:POSE(22,20,22,20,6,0,6,0,0,0)},
 {t:'Un bébé qui fait ses premiers pas',e:'👶',p:POSE(70,30,70,30,22,-10,22,-10,0,10)},
 {t:'Un agent qui fait la circulation',e:'🚦',p:POSE(92,0,150,0,4,0,4,0,0,0)},
 {t:'Une théière : une anse, un bec verseur',e:'☕',p:POSE(40,-120,70,40,3,0,3,0,10,8)},
 {t:'Un cactus en plein désert',e:'🌵',p:POSE(90,88,88,-88,2,0,2,0,0,0)},
 {t:'Un coureur qui franchit la ligne d’arrivée',e:'🏁',p:POSE(140,20,120,-10,10,0,40,-70,8,-12)}];

/* pas de danse du mannequin : deux poses qui alternent */
const DANSE={
 disco:[POSE(40,-120,140,0,6,0,26,0,-7,6),POSE(140,0,40,-120,26,0,6,0,7,-6)],
 twist:[POSE(60,-70,60,-50,14,-12,20,-30,-8,0),POSE(60,-50,60,-70,20,-30,14,-12,8,0)],
 robot:[POSE(80,-80,95,85,9,0,9,0,-7,12),POSE(95,85,80,-80,9,0,9,0,7,-12)],
 mains:[POSE(150,12,150,-12,10,0,10,0,-7,0),POSE(150,-12,150,12,10,0,10,0,7,0)],
 pingouin:[POSE(22,20,22,20,6,0,6,0,-10,6),POSE(22,20,22,20,6,0,6,0,10,-6)],
 classique:[POSE(150,45,150,45,2,0,72,0,-6,8),POSE(100,10,100,10,2,0,10,0,0,0)],
 rock:[POSE(82,25,32,-85,30,0,26,-32,-12,-18),POSE(70,40,40,-70,26,-32,30,0,10,-10)],
 cancan:[POSE(40,-120,40,-120,0,0,80,10,-4,0),POSE(40,-120,40,-120,80,10,0,0,4,0)],
 slow:[POSE(50,-60,50,-60,4,0,8,0,-8,10),POSE(50,-60,50,-60,8,0,4,0,8,-10)],
 egypte:[POSE(90,88,88,-88,10,0,10,-20,-4,0),POSE(88,-88,90,88,10,-20,10,0,4,0)],
 saute:[POSE(125,0,125,0,22,0,22,0,0,0),POSE(30,0,30,0,4,0,4,0,0,0)],
 flamenco:[POSE(160,30,50,-110,4,0,10,0,-6,8),POSE(50,-110,160,30,10,0,4,0,6,-8)],
 country:[POSE(40,-120,40,-120,0,0,30,-60,0,0),POSE(40,-120,40,-120,30,-60,0,0,0,0)],
 vague:[POSE(100,-30,80,30,8,0,8,0,-5,0),POSE(80,30,100,-30,8,0,8,0,5,0)]};

/* Le cercle de danse : t = style imposé, e = pictogramme, d = pas du mannequin, v = vitesse */
const STYLES=[
 {t:'Disco des années 70',e:'🕺',d:'disco'},{t:'Rock’n’roll endiablé',e:'🎸',d:'rock'},{t:'Robot rouillé',e:'🤖',d:'robot',v:.7},{t:'Danse classique, tout en grâce',e:'🩰',d:'classique',v:.6},
 {t:'Twist jusqu’au sol… ou presque',e:'🌀',d:'twist',v:1.3},{t:'La danse des pingouins',e:'🐧',d:'pingouin'},{t:'Slow tout seul, très amoureux',e:'💘',d:'slow',v:.5},{t:'French cancan',e:'💃',d:'cancan'},
 {t:'Danse égyptienne, de profil',e:'🏺',d:'egypte',v:.8},{t:'Flamenco passionné',e:'🌹',d:'flamenco',v:.8},{t:'Country, les pouces dans la ceinture',e:'🤠',d:'country'},{t:'Bras en l’air, comme en festival',e:'🙌',d:'mains'},
 {t:'Aérobic des années 80',e:'🏋️',d:'saute',v:1.2},{t:'Hip-hop : la vague dans les bras',e:'🌊',d:'vague'},{t:'Au ralenti, comme sous l’eau',e:'🐢',d:'vague',v:.35},{t:'En accéléré, comme un vieux film',e:'⏩',d:'twist',v:1.9},
 {t:'La danse de la pluie',e:'🌧️',d:'mains',v:.8},{t:'Charleston',e:'🎩',d:'cancan',v:1.3},{t:'Zumba survoltée',e:'🔥',d:'saute',v:1.4},{t:'Valse avec un partenaire invisible',e:'👻',d:'slow',v:.7},
 {t:'Pogo, mais sans se toucher',e:'🤘',d:'saute',v:1.5},{t:'La danse du crabe',e:'🦀',d:'pingouin',v:1.3},{t:'Moonwalk approximatif',e:'🌙',d:'slow'},{t:'La danse de la victoire',e:'🏆',d:'mains',v:1.2},
 {t:'Danse du tonton au mariage',e:'🥂',d:'disco',v:.8},{t:'Danse du robot ménager',e:'🧹',d:'robot',v:1.2},{t:'Comme une marionnette à fils',e:'🎭',d:'egypte',v:1.1},{t:'Sirtaki, bras sur des épaules invisibles',e:'🏛️',d:'country',v:.8},
 {t:'Danse du spaghetti trop cuit',e:'🍝',d:'vague',v:.7},{t:'Comme si le sol était brûlant',e:'🌶️',d:'saute',v:1.7}];
/* qui vient danser au centre (en plus des quatre côtés de la piste) */
const QUI=['Ceux qui portent du noir','Ceux qui ont des lunettes','Les moins de 15 ans','Les plus de 40 ans','Ceux qui sont nés en été','Ceux qui ont un A dans leur prénom','Ceux qui ont repris du dessert','Ceux qui portent des baskets',
 'Ceux qui ont un animal à la maison','Les aînés de la famille','Ceux qui se sont couchés après minuit hier','Ceux qui portent du bleu','Ceux qui savent siffler','Ceux qui n’ont pas encore dansé','Les plus grands… et les plus petits',
 'Ceux qui ont les yeux marron','Ceux qui chantent sous la douche','Ceux qui ont une montre','Ceux qui aiment les épinards','Les barbus et les moustachus','Ceux qui sont nés un jour pair','Ceux qui ont déjà raté une recette','Les gauchers, et ceux qui auraient aimé l’être','Les benjamins de la famille'];

/* Patate chaude : gages pour tous */
const GAGES=[
 ['🦀','Fais le tour de la piste en marchant comme un crabe.'],['🎤','Chante « Joyeux anniversaire » comme un chanteur d’opéra.'],['🐔','Imite une poule qui vient de pondre un œuf carré.'],['🕺','Danse comme si personne ne te regardait.'],
 ['🤖','Présente-toi avec une voix de robot.'],['🐒','Fais le singe jusqu’à ce que quelqu’un rie.'],['🌬️','Marche contre une tempête que toi seul peux sentir.'],['👑','Salue tout le monde comme une reine depuis son carrosse.'],
 ['🧊','Reste figé comme un glaçon pendant que les autres essaient de te faire rire.'],['🍝','Mange un plat de spaghettis imaginaires… vraiment très longs.'],['🦸','Prends trois poses de super-héros à la suite.'],['📺','Présente la météo de demain : il va pleuvoir des bonbons.'],
 ['🐘','Barris comme un éléphant et fais la trompe avec ton bras.'],['🎸','Joue un solo de guitare imaginaire comme une rock star.'],['🧽','Lave une vitre imaginaire sans oublier les coins.'],['🐸','Fais cinq sauts de grenouille.'],
 ['😂','Raconte une blague. Si personne ne rit, tout le monde fait « bouh ».'],['🐧','Marche comme un pingouin jusqu’à ton voisin et serre-lui l’aile.'],['🧙','Jette un sort à ton voisin : il devient une grenouille pendant cinq secondes.'],['👯','Choisis un partenaire : il devient ton miroir et copie tous tes gestes.'],
 ['🎁','Rejoue ta tête quand tu ouvres un cadeau complètement raté.'],['🦖','Déplace-toi comme un tyrannosaure aux tout petits bras.'],['🏋️','Soulève une haltère imaginaire beaucoup trop lourde.'],['🐍','Dis ton prénom en sifflant comme un serpent.'],
 ['💃','Invite quelqu’un pour un tango de dix secondes.'],['🥁','Fais un solo de batterie sur tes cuisses.'],['🚀','Fais le compte à rebours et décolle comme une fusée.'],['🧟','Traverse la piste en zombie très poli qui dit bonjour à chacun.'],
 ['🐈','Miaule une chanson connue : les autres doivent la deviner.'],['🎩','Fais un tour de magie complètement raté, avec le sourire.'],['👶','Demande un verre d’eau en parlant comme un bébé.'],['🏄','Surfe sur une vague géante sans tomber.'],
 ['🤫','Dis « anticonstitutionnellement » trois fois sans te tromper.'],['🦩','Tiens sur une jambe comme un flamant rose jusqu’à la fin du chrono.'],['🎬','Meurs de façon très dramatique… au ralenti et debout.'],['📣','Donne un ordre royal : tout le monde l’exécute une fois.'],
 ['🐝','Bourdonne autour de la piste et choisis ta fleur préférée.'],['🏓','Joue un match de ping-pong tout seul, des deux côtés de la table.'],['🕵️','Traverse la piste en agent secret qui évite des lasers.'],['🥶','Entre tout doucement dans une eau à douze degrés.'],
 ['🤸','Invente un pas de danse et donne-lui un nom : tout le monde le refait.'],['🦜','Répète tout ce que dit ton voisin, comme un perroquet, jusqu’à la fin du chrono.'],['🎻','Dirige un orchestre invisible pour le grand final.'],['🧗','Escalade un mur imaginaire jusqu’au sommet.']];
/* gages en plus pour les soirées entre adultes */
const GAGES_ADULTES=[
 ['🥂','Porte un toast très solennel… en l’honneur de la patate.'],['🐐','Annonce à ton patron imaginaire que tu pars élever des chèvres.'],['📞','Rejoue ton dernier appel avec un démarcheur téléphonique.'],['💌','Déclare ta flamme… au vidéoprojecteur.'],
 ['🕺','Montre ton pas de danse secret, celui des mariages à trois heures du matin.'],['🚗','Fais un créneau imaginaire devant un public très critique.'],['👨‍🍳','Présente ton plat signature comme dans une émission de cuisine.'],['⏰','Rejoue ton lundi matin en accéléré.'],
 ['🎧','Fais le DJ : annonce le prochain morceau comme en boîte de nuit en 1998.'],['🧘','Donne un cours de yoga de dix secondes, très inspiré.'],['🗳️','Fais un discours : tu es candidat à la présidence de la soirée.'],['🎅','Passe un entretien d’embauche pour devenir Père Noël.'],
 ['🛒','Pousse un caddie imaginaire qui tire à gauche.'],['📱','Cherche du réseau partout dans la pièce, téléphone invisible en l’air.'],['⚽','Commente la soirée comme un match de foot pendant dix secondes.'],['🧳','Mime ton retour de vacances quand la valise ne ferme plus.'],
 ['🏠','Fais visiter la pièce comme un agent immobilier beaucoup trop enthousiaste.'],['💤','Imite quelqu’un qui lutte contre le sommeil en pleine réunion.']];

/* Tableaux vivants : scènes à former à tout le groupe */
const TABLEAUX=[
 ['🛷','Un bobsleigh en pleine descente'],['🚇','Le métro à l’heure de pointe'],['🎻','Un orchestre symphonique en plein concert'],['🏉','Une équipe de rugby pendant l’hymne'],['🗿','Les statues de l’île de Pâques'],
 ['🐧','Des manchots serrés sur la banquise'],['🎠','Un manège de chevaux de bois'],['🚣','Une équipe d’aviron en pleine course'],['🎸','Un groupe de rock pendant le solo final'],['📸','Une photo de classe en 1950'],
 ['🥖','La queue à la boulangerie le dimanche matin'],['🧟','Une horde de zombies… très élégants'],['🏛️','Un musée de statues grecques'],['🚌','Un bus qui freine d’un coup'],['🎢','Des montagnes russes dans la grande descente'],
 ['🌊','Des surfeurs sur la même vague'],['⚽','Le mur des joueurs avant le coup franc'],['🎬','Une scène d’action au ralenti'],['🏕️','Un feu de camp, guitare et chamallows'],['🐜','Des fourmis qui portent une miette géante'],
 ['🚀','Des astronautes au décollage'],['👑','La cour du roi : le roi, la reine, les gardes et le fou'],['🧗','Une cordée qui arrive au sommet'],['🦸','Des super-héros sur l’affiche du film'],['💇','Un salon de coiffure débordé'],
 ['🏖️','Une plage bondée au mois d’août'],['🎂','Un anniversaire, juste avant de souffler les bougies'],['🪂','Des parachutistes en chute libre, main dans la main'],['🎣','Des pêcheurs qui ont une touche énorme'],['🚦','Un embouteillage, klaxons compris'],
 ['🎄','Un sapin de Noël et ses guirlandes'],['🧘','Un cours de yoga où personne n’y arrive'],['🕰️','Une horloge : les chiffres et les deux aiguilles'],['🎭','La pose finale d’une comédie musicale'],['🦆','Une maman cane et ses canetons qui traversent'],['🏆','Le podium et la remise des médailles']];

/* Défilé tapis rouge : démarches imposées */
const DEMARCHES=[
 ['👠','Mannequin de haute couture'],['🤖','Robot rouillé'],['🤠','Cow-boy qui entre au saloon'],['🐧','Pingouin très pressé'],['👨‍🚀','Astronaute sur la Lune'],['👵','Mamie dynamique'],['🕵️','Agent secret en mission'],['🌟','Star qui salue ses fans'],
 ['🥚','Comme si tu marchais sur des œufs'],['🌬️','Contre un vent de tempête'],['🐢','Au ralenti'],['🧟','Zombie élégant'],['🦀','En crabe'],['🎪','Funambule sur son fil'],['👶','Bébé qui apprend à marcher'],['👑','Roi ou reine en grand cortège'],
 ['🥷','Ninja très discret'],['🌙','En marche arrière, façon moonwalk'],['🦘','Kangourou'],['🐈','Chat qui défile, la queue haute'],['👟','Top model qui a perdu une chaussure'],['💪','Culturiste qui montre tout'],['🩰','Danseuse étoile sur les pointes'],['🦆','Canard pressé'],
 ['🗼','Géant qui enjambe les immeubles'],['🏖️','Sur du sable brûlant'],['🎩','Magicien qui salue son public'],['🐘','Éléphant, la trompe en avant'],['🧳','Voyageur en retard pour son train'],['🤴','Prince charmant très sûr de lui'],['🕺','En dansant le disco'],['🦩','Flamant rose, un pas sur deux sur une patte'],
 ['🧊','Sur une patinoire, sans patins'],['🎈','Léger comme un ballon qui s’envole']];

/* Le juste chiffre : q = question, a..b = bornes de la règle, v = bonne valeur, r = réponse affichée, n = niveau (1 enfants, 2 tous, 3 adultes) */
const CHIFFRES=[
 {q:'Combien de pattes a une araignée ?',a:0,b:12,v:8,r:'8 pattes',n:1},{q:'Combien de couleurs dans l’arc-en-ciel ?',a:0,b:12,v:7,r:'7 couleurs',n:1},{q:'Combien de lettres dans l’alphabet ?',a:0,b:40,v:26,r:'26 lettres',n:1},
 {q:'Combien de pattes a une fourmi ?',a:0,b:12,v:6,r:'6 pattes',n:1},{q:'Combien de planètes dans le système solaire ?',a:0,b:16,v:8,r:'8 planètes',n:1},{q:'Combien de jours en février les années bissextiles ?',a:20,b:35,v:29,r:'29 jours',n:1},
 {q:'Combien de nains accompagnent Blanche-Neige ?',a:0,b:12,v:7,r:'7 nains',n:1},{q:'Combien d’anneaux sur le drapeau olympique ?',a:0,b:10,v:5,r:'5 anneaux',n:1},{q:'Combien de cordes sur une guitare classique ?',a:0,b:12,v:6,r:'6 cordes',n:1},
 {q:'Combien de zéros dans un million ?',a:0,b:12,v:6,r:'6 zéros',n:1},{q:'Combien de minutes dure un match de football ?',a:0,b:150,v:90,r:'90 minutes',n:1},{q:'Combien de cœurs a une pieuvre ?',a:0,b:10,v:3,r:'3 cœurs',n:1},
 {q:'Combien de dents a un adulte, dents de sagesse comprises ?',a:0,b:50,v:32,r:'32 dents',n:2},{q:'Combien d’os dans le corps d’un adulte ?',a:0,b:400,v:206,r:'206 os',n:2},{q:'Quelle est la hauteur de la tour Eiffel, en mètres ?',a:0,b:500,v:330,r:'330 mètres',n:2},
 {q:'En quelle année a-t-on marché sur la Lune pour la première fois ?',a:1900,b:2000,v:1969,r:'En 1969',n:2},{q:'Combien de touches sur un piano ?',a:0,b:120,v:88,r:'88 touches',n:2},{q:'Combien de cases sur un échiquier ?',a:0,b:100,v:64,r:'64 cases',n:2},
 {q:'Combien de pays dans l’Union européenne ?',a:0,b:50,v:27,r:'27 pays',n:2},{q:'Combien de kilomètres mesure un marathon ?',a:0,b:100,v:42.2,r:'42,195 km',n:2},{q:'Combien de départements en France ?',a:0,b:150,v:101,r:'101 départements',n:2},
 {q:'Combien de pattes a un homard ?',a:0,b:16,v:10,r:'10 pattes',n:2},{q:'Combien d’étoiles sur le drapeau européen ?',a:0,b:30,v:12,r:'12 étoiles',n:2},{q:'Combien d’étoiles sur le drapeau des États-Unis ?',a:0,b:100,v:50,r:'50 étoiles',n:2},
 {q:'Combien de mètres mesure une piscine olympique ?',a:0,b:100,v:50,r:'50 mètres',n:2},{q:'Combien pèse une baguette de pain, en grammes ?',a:0,b:500,v:250,r:'250 grammes',n:2},{q:'En combien de jours Phileas Fogg fait-il le tour du monde ?',a:0,b:200,v:80,r:'80 jours',n:2},
 {q:'Combien de secondes dans une heure ?',a:0,b:6000,v:3600,r:'3 600 secondes',n:2},{q:'Combien d’heures par jour dort un chat, en moyenne ?',a:0,b:24,v:14,r:'Environ 14 heures',n:2},{q:'À quelle vitesse court un guépard, en km/h ?',a:0,b:200,v:110,r:'Environ 110 km/h',n:2},
 {q:'Combien de litres de sang dans le corps d’un adulte ?',a:0,b:15,v:5,r:'Environ 5 litres',n:2},{q:'Quelle est l’altitude du mont Blanc, en mètres ?',a:0,b:9000,v:4806,r:'Environ 4 806 mètres',n:2},{q:'À quelle vitesse roule un TGV en service, en km/h ?',a:0,b:600,v:320,r:'320 km/h',n:2},
 {q:'Combien de marches jusqu’au sommet de la tour Eiffel ?',a:0,b:3000,v:1665,r:'1 665 marches',n:3},{q:'Combien de jours dure une année sur Mars ?',a:0,b:1000,v:687,r:'687 jours terrestres',n:3},{q:'En combien de minutes la lumière du Soleil atteint-elle la Terre ?',a:0,b:20,v:8.3,r:'Un peu plus de 8 minutes',n:3},
 {q:'Combien d’années a duré la guerre de Cent Ans ?',a:0,b:200,v:116,r:'116 ans',n:3},{q:'Combien de fuseaux horaires compte la Russie ?',a:0,b:20,v:11,r:'11 fuseaux horaires',n:3},{q:'En quelle année est tombé le mur de Berlin ?',a:1900,b:2000,v:1989,r:'En 1989',n:3},
 {q:'En quelle année la tour Eiffel a-t-elle été inaugurée ?',a:1800,b:1950,v:1889,r:'En 1889',n:3},{q:'Quelle est la température à la surface du Soleil, en degrés ?',a:0,b:10000,v:5500,r:'Environ 5 500 degrés',n:3},{q:'Combien de milliers de kilomètres séparent la Terre de la Lune ?',a:0,b:1000,v:384,r:'384 000 km',n:3},
 {q:'Combien pèse un éléphant d’Afrique adulte, en tonnes ?',a:0,b:15,v:6,r:'Environ 6 tonnes',n:3},{q:'À quel âge Mozart a-t-il composé ses premiers morceaux ?',a:0,b:20,v:5,r:'À 5 ans',n:3},{q:'Combien de milliers de kilomètres mesure la Grande Muraille de Chine ?',a:0,b:40,v:21,r:'Environ 21 000 km',n:3}];
