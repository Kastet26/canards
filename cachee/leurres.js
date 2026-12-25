/* L'image cachée : les fausses réponses proposées au joueur qui a buzzé, et les gages.
   Pour une photo, les leurres viennent d'abord de la famille de sa réponse (des choses qui lui ressemblent), puis des familles voisines
   du même rayon. Deux garde-fous pour que la bonne réponse ne se discute jamais :
     CONFUS      : des réponses qu'on ne propose jamais ensemble (trop proches à l'œil, ou deux noms pour la même chose) ;
     GENERIQUES  : un mot général et ses cas particuliers (« un chien » et « un bouledogue ») ne sont jamais proposés ensemble,
                   mais deux cas particuliers peuvent l'être.
   SUR_MESURE donne des leurres choisis à la main pour quelques photos (pièges amusants : un cactus et des cornichons).
   Pour ajouter une photo : sa réponse doit figurer dans au moins une famille ; outils/verif.mjs le contrôle. */
const FAMILLES=[
/* ----- animaux ----- */
['animal','un lion|un lynx|un guépard|un léopard|un chat|un tigre|un puma|un jaguar|une panthère noire|un ocelot|un serval|un caracal'],
['animal','un renard|un loup|un chien|un bouledogue|une hyène|un chacal|un coyote|un fennec|un lycaon|un caniche|un teckel|un husky|un dingo'],
['animal','un ours polaire|un ours brun|un panda|un panda roux|un koala|un raton laveur|un paresseux|un blaireau|un wombat|un glouton|un tapir|un fourmilier'],
['animal','une girafe|un rhinocéros|un zèbre|un éléphant|un hippopotame|un phacochère|une autruche|un dromadaire|un buffle|un bison|un gnou|une antilope|une gazelle|un okapi|un chameau|un yack|un émeu|un kangourou|un sanglier'],
['animal','une vache|une chèvre|un cheval|un mouton|un âne|un coq|un dindon|un canard|un lapin|un lama|un cochon|une poule|une oie|un poney|un mulet|un alpaga|un taureau|un bélier|un lièvre|une pintade|un zébu|un bouc'],
['animal','un bouquetin|un cerf|un renne|un écureuil|un hérisson|un chamois|un mouflon|un sanglier|une marmotte|un daim|un élan|un chevreuil|un blaireau|un castor|un caribou|une antilope|une gazelle|un kangourou'],
['animal','un hamster|une souris|un furet|un chien de prairie|un suricate|une loutre|un échidné|un hérisson|un écureuil|un lémurien|un rat|un cochon d\'Inde|une belette|un castor|une marmotte|une taupe|une gerbille|une mangouste|un porc-épic|un putois|une hermine|un vison|un ragondin|un chinchilla|un tamia|un tatou|un opossum'],
['animal','un singe|un gorille|un chimpanzé|un orang-outan|un babouin|un ouistiti|un gibbon|un mandrill|un macaque|un lémurien|un paresseux|un koala'],
['animal','un dauphin|un phoque|une otarie|un morse|une baleine|un béluga|un requin|une raie|un manchot|une orque|un lamantin|un narval|un espadon|un cachalot|un marsouin|un éléphant de mer|un thon|une murène|un poisson-lune|une tortue de mer'],
['animal','un poisson-clown|une étoile de mer|une méduse|un hippocampe|un crabe|un homard|une pieuvre|un oursin|une crevette|une langouste|un calamar|un poisson rouge|une anémone de mer|une écrevisse|une seiche|un bernard-l\'ermite|une huître|un poisson-chat|un piranha|du corail|une éponge de mer'],
['animal','une tortue|un lézard|un serpent|une grenouille|un caméléon|un gecko|un iguane|un crocodile|une salamandre|un crapaud|un varan|un triton|un alligator|un dragon de Komodo|un orvet|une vipère|un boa|un python|un cobra|un axolotl|une anguille|un tatou'],
['animal','une autruche|un manchot|un coq|un hibou|une chouette|un canard|un cygne|un perroquet|un cacatoès|un dindon|un flamant rose|un toucan|un pélican|un paon|un aigle|un pigeon|une mouette|une cigogne|un héron|un corbeau|un faucon|un vautour|une oie|une pie|un colibri|un martin-pêcheur|un ibis|un marabout|un calao|un faisan|un albatros|un cormoran|une grue|un ara|une perruche|une colombe'],
['animal','une abeille|un scorpion|une araignée|une chenille|un papillon|un escargot|une limace|une libellule|une coccinelle|une fourmi|une sauterelle|une guêpe|un bourdon|une mouche|un moustique|un scarabée|un criquet|une mante religieuse|un mille-pattes|un ver de terre|une cigale|un grillon|un frelon|une punaise|un perce-oreille|un cafard|une tique|un phasme|une mygale|un ver à soie|un doryphore|une sangsue'],
/* ----- à table ----- */
['table','une pomme|une fraise|une tomate|une orange|un pamplemousse|une pêche|un ananas|une pastèque|une grenade|une banane|un citron|du raisin|un kiwi|des framboises|des myrtilles|une poire|un abricot|une nectarine|une mandarine|des cerises|une mangue|un melon|une figue|une prune|des mûres|un citron vert|une papaye|des litchis|une noix de coco|des groseilles|un fruit de la passion|un coing|une goyave|du cassis|un kaki'],
['table','un chou|un brocoli|un chou romanesco|un poivron|un champignon|un artichaut|des asperges|des piments|un épi de maïs|un oignon|des aubergines|de l\'ail|une courgette|un concombre|des carottes|un poireau|des radis|une échalote|un navet|une betterave|une salade|des épinards|des haricots verts|des petits pois|une citrouille|un chou-fleur|un fenouil|un céleri|une endive|des pommes de terre|une patate douce|du gingembre|un avocat'],
['table','un croissant|une gaufre|des pancakes|du pop-corn|un cupcake|un cookie|une tarte aux fraises|une glace|un tiramisu|un cheesecake|des sucettes|des crêpes|un muffin|un macaron|un éclair au chocolat|un beignet|un donut|un brownie|une madeleine|un chou à la crème|un flan|un mille-feuille|un pain au chocolat|une brioche|un sorbet|une crème brûlée|une mousse au chocolat|une meringue|des bonbons|une barbe à papa|des guimauves|du nougat|une tarte au citron|un fraisier|un pain d\'épices|une tarte Tatin|un fondant au chocolat|des churros|un cannelé|une île flottante'],
['table','un hot-dog|une pizza|un taco|un hamburger|des frites|des pâtes|un sandwich|des saucisses|un œuf au plat|une quiche|un kebab|un burrito|un croque-monsieur|des lasagnes|des raviolis|du riz|une omelette|des brochettes|des merguez|des nuggets|une tarte flambée|une galette|des nems|des sushis|une raclette|une paella|un couscous|une salade composée|des spaghettis|un gratin|une soupe|des moules|un bagel|un cordon-bleu|une crêpe salée'],
['table','des olives|du fromage|du pain|un bretzel|des cacahuètes|des noix|du pop-corn|des chips|des noisettes|des amandes|des pistaches|des noix de cajou|des marrons|du beurre|du jambon|du saucisson|des œufs durs|une baguette|des cornichons|des radis|des biscuits apéritif|des raisins secs|des dattes|des pois chiches|des graines de tournesol|du pâté|des tomates cerises'],
['table','un café|un thé|un chocolat chaud|un cappuccino|une soupe|un verre de lait|un jus d\'orange|un smoothie|un milk-shake|une bière|une tisane|un bol de céréales|un yaourt|une théière|une cafetière|une carafe|une bouilloire|un sucrier|un pot de confiture|une compote|une crème caramel'],
/* ----- objets ----- */
['objet','une bouilloire|une fourchette|une poêle|une théière|une casserole|une cuillère|un couteau|une louche|une cafetière|un grille-pain|un mixeur|une balance de cuisine|une passoire|un wok|un rouleau à pâtisserie|un moulin à café|un fouet de cuisine|une râpe|un tire-bouchon|un saladier|une cocotte|un presse-agrumes|une spatule|un économe|un ouvre-boîte|une carafe|un entonnoir|une pince à salade'],
['objet','un réveil|une horloge|une montre à gousset|un sablier|un minuteur|un chronomètre|un baromètre|un métronome|un thermomètre|une boussole|un cadran solaire|un pèse-personne|une montre|un compteur de vitesse|un calendrier|une règle|un mètre ruban|un podomètre'],
['objet','une bougie|une ampoule|une lampe|une lanterne|une lampe de poche|un lustre|un projecteur|une guirlande|un néon|une allumette|un lampadaire|un briquet|un phare de voiture|une boule à facettes|un feu de camp|une veilleuse|un chandelier|une luciole'],
['objet','une baignoire|un lit|un lavabo|une douche|un canapé|un hamac|un fauteuil|un évier|une armoire|un berceau|une chaise longue|un banc|une commode|un tabouret|un bidet|un bac à sable|un abreuvoir|une barque|une pataugeoire'],
['objet','un téléphone|un ventilateur|une machine à coudre|une machine à écrire|une cloche|un fer à repasser|un aspirateur|une radio|un tourne-disque|un interphone|une calculatrice|un radiateur|un sèche-cheveux|une caisse enregistreuse|un métier à tisser|une télévision|un ordinateur|une imprimante|un climatiseur|une hélice|un gong|un projecteur de cinéma|une balance|un piano mécanique|un rouet|un télégraphe|un talkie-walkie|une boîte à musique'],
['objet','un ballon de football|un billard|un dé|un jeu d\'échecs|un skateboard|une balle de golf|un cerf-volant|un toboggan|une balle de tennis|un ballon de basket|un ballon de rugby|une boule de pétanque|une boule de bowling|une balle de ping-pong|un baby-foot|une table de ping-pong|un flipper|un jeu de dames|des dominos|des cartes à jouer|une trottinette|des rollers|un snowboard|une luge|une planche de surf|un frisbee|un boomerang|un yo-yo|une toupie|un volant de badminton|une balançoire|un trampoline|un tourniquet|des fléchettes|un jeu de quilles|un puzzle|un ballon de plage|une raquette|un casque de vélo|des skis'],
['objet','des jumelles|des lunettes de soleil|des écouteurs|un micro|des lunettes|un masque de plongée|un casque audio|un haut-parleur|un mégaphone|un télescope|une longue-vue|une loupe|un microscope|un appareil photo|une caméra|un stéthoscope|un sifflet|un talkie-walkie|un masque de ski|un pommeau de douche|une lampe de poche|des jumelles de théâtre|un casque de moto'],
['objet','un chapeau de cow-boy|un diadème|un sombrero|une casquette|une couronne|un collier|une bague|un éventail|un chapeau de paille|un béret|un haut-de-forme|un bracelet|une broche|un masque de carnaval|une cravate|un nœud papillon|un casque de chantier|un bonnet|un lustre|un chandelier|un peigne|une barrette'],
['objet','une pièce de monnaie|une boussole|une épée|un crâne|une médaille|un jeton|un sabre|un bouclier|un casque de chevalier|une armure|une lance|une hache|un arc|un fossile|un coffre au trésor|une clé|un cadenas|un lingot|un bouton|une capsule|une plaque d\'égout|un macaron|un biscuit|un médaillon|un porte-monnaie'],
['objet','un ours en peluche|une poupée|une marionnette|un lapin en peluche|une toupie|un yo-yo|un robot|un cheval à bascule|des cubes|un train électrique|une petite voiture|un pantin|un parasol|un parapluie|un transat|une bouée|un seau de plage|un ballon de plage|un coussin|un chien en peluche|un nain de jardin|une mascotte'],
['objet','un cadran solaire|un chariot de supermarché|un escalator|un globe terrestre|un panneau stop|un pylône électrique|un tonneau|une antenne parabolique|une bouche d\'incendie|une tente|un bonhomme de neige|une boîte aux lettres|un lampadaire|un parcmètre|un feu tricolore|un panneau sens interdit|un cône de chantier|un igloo|un tipi|une caravane|une yourte|une antenne relais|une grue|un derrick|une échelle|un escalier|un ascenseur|un tapis roulant|un radar|un satellite|un panneau solaire|une poussette|une brouette|un panier|une mappemonde|un château d\'eau|un puits|une fontaine|un banc|une cabine téléphonique|une poubelle|un extincteur|une pompe à essence|un épouvantail|une statue|un totem|un transat|un barbecue|un arrosoir|un seau|une jarre|un bidon|un échafaudage|un tunnel|une boule à neige|une boule de cristal|un robinet'],
['musique','un piano|un orgue|une guitare|un violon|une batterie|une trompette|un saxophone|un accordéon|une harpe|une flûte|une clarinette|un trombone|un tuba|un cor|un clairon|une contrebasse|un violoncelle|un banjo|un ukulélé|une mandoline|un synthétiseur|un clavecin|un harmonica|un tambourin|un xylophone|un djembé|des cymbales|des maracas|une cornemuse|un bandonéon|un tam-tam|une cithare|un triangle|des castagnettes|un hautbois|un basson'],
/* ----- transports ----- */
['transport','un vélo|un tandem|une moto|un scooter|un pick-up|un camion-citerne|un taxi|une ambulance|un tracteur|une motoneige|une trottinette|un tricycle|un monocycle|un quad|une mobylette|un side-car|un bus|un autocar|un camion de pompiers|une voiture de police|une dépanneuse|une bétonnière|un bulldozer|une pelleteuse|une moissonneuse-batteuse|un camping-car|une limousine|une camionnette|une voiture de course|un kart|une décapotable|un 4x4|un semi-remorque|un camion-benne|un chasse-neige|une dameuse|un tuk-tuk|un pousse-pousse|une calèche|un vélo cargo|un grand-bi|un jet-ski|un traîneau'],
['transport','un TGV|une locomotive|un tramway|un téléphérique|un métro|un train de marchandises|un funiculaire|un télésiège|une télécabine|un train à vapeur|un monorail|un wagon|un trolleybus|un bus|un autocar|un petit train touristique|un ascenseur|un téléski'],
['transport','un hélicoptère|un avion|un hydravion|des montgolfières|un parapente|un planeur|un avion de chasse|un dirigeable|une fusée|un drone|un deltaplane|un parachute|un ULM|un cerf-volant|un avion de ligne|un biplan|un canadair|une navette spatiale|un satellite|un autogire'],
['transport','une barque|un sous-marin|un voilier|un catamaran|un kayak|une pirogue|une gondole|un pédalo|un jet-ski|un paquebot|une péniche|un chalutier|un remorqueur|un ferry|un yacht|un trimaran|une planche à voile|un radeau|un canot pneumatique|un porte-conteneurs|un bateau à aubes|une jonque|un drakkar|un aéroglisseur|un canoë|une goélette|un hors-bord|une baleine|une orque|une bouée'],
/* ----- lieux et nature ----- */
['lieu','un château fort|un château|une mosquée|une cathédrale|un palais|un manoir|une forteresse|une abbaye|un monastère|une église|un temple|une pagode|un hôtel de ville|une gare|un opéra|un musée|une prison|un beffroi|une pyramide|un gratte-ciel|une université|un parlement|un observatoire|un donjon|un arc de triomphe|une bibliothèque|un théâtre|un casino|une caserne|un hôpital|un grand hôtel'],
['lieu','un phare|des moulins à vent|une éolienne|une cabane dans les arbres|une ruche|un barrage|un sémaphore|un château d\'eau|un minaret|un clocher|un silo|un chalet|un mirador|un kiosque|un nichoir|un pigeonnier|un moulin à eau|une grange|une serre|un igloo|un refuge de montagne|un puits|un lavoir|une écluse|une cheminée d\'usine|une tour de contrôle|un château de sable|un totem'],
['lieu','une piscine|une grande roue|un manège|des montagnes russes|un labyrinthe|un pont suspendu|un feu d\'artifice|un jet d\'eau|un jacuzzi|un aquarium|une patinoire|un toboggan aquatique|un carrousel|des autos tamponneuses|un chapiteau|un stade|un terrain de golf|un jardin|un potager|un vignoble|une rizière|un champ de lavande|une passerelle|un viaduc|un aqueduc|une tyrolienne|une fontaine|un lac|un port|une plage|un camping|un mini-golf|une piste de ski|un circuit automobile|un skatepark|un plongeoir|un château gonflable|un train fantôme|une plantation de thé|une voie ferrée'],
['lieu','un volcan|une cascade|un arc-en-ciel|un iceberg|un geyser|une montagne|une dune|une falaise|un canyon|un glacier|une banquise|un torrent|une source chaude|une aurore boréale|un éclair|une tornade|un coucher de soleil|un nuage|une île|une grotte|une forêt|un récif|une vague|un incendie de forêt|un lac|un désert|un marais|une avalanche'],
['lieu','un cactus|des bambous|un bonsaï|un sapin|un palmier|un baobab|de la canne à sucre|des roseaux|un aloe vera|une fougère|un saule pleureur|du lierre|un olivier|un chêne|un bananier|une vigne|du houx|un séquoia'],
['lieu','un tournesol|une rose|des tulipes|un pissenlit|une marguerite|une pâquerette|un coquelicot|une pivoine|un camélia|une orchidée|de la lavande|des jonquilles|un nénuphar|du muguet|des crocus|un iris|un chardon|un bouton d\'or|un hortensia|un dahlia|un hibiscus|des coquelicots|des jacinthes|un géranium|un lys|une violette|des pensées|du mimosa|un œillet|une anémone|un lotus|un souci']];

const GENERIQUES=[
'un chien>un bouledogue|un caniche|un teckel|un husky|un dingo',
'un singe>un gorille|un chimpanzé|un orang-outan|un babouin|un ouistiti|un gibbon|un mandrill|un macaque|un lémurien',
'un lézard>un gecko|un iguane|un caméléon|un varan|un dragon de Komodo|une salamandre|un triton|un orvet',
'un serpent>une vipère|un boa|un python|un cobra|un orvet|une anguille',
'un perroquet>un cacatoès|un ara|une perruche',
'un champignon>une truffe',
'un chou>un chou romanesco|un chou-fleur|un brocoli',
'des bonbons>des sucettes|des guimauves|du nougat',
'des pâtes>des spaghettis|des lasagnes|des raviolis',
'du fromage>une raclette',
'du pain>une baguette|une brioche|un bagel',
'une horloge>un réveil|une montre à gousset|un chronomètre|un minuteur|un cadran solaire',
'des lunettes>des lunettes de soleil',
'un vélo>un tandem|un vélo cargo|un grand-bi',
'un avion>un hydravion|un avion de chasse|un avion de ligne|un planeur|un biplan|un canadair|un ULM',
'un voilier>un catamaran|un trimaran|une goélette|une jonque|un yacht',
'un manège>une grande roue|un carrousel|des montagnes russes|des autos tamponneuses|un train fantôme',
'une tortue>une tortue de mer',
'une baleine>un cachalot',
'un ballon de football>un ballon de plage'];

const CONFUS=[
/* animaux */
'un léopard|un jaguar|une panthère noire|un ocelot|un serval','un lynx|un caracal|un serval','un chat|un ocelot|un serval','un loup|un husky|un chacal|un coyote|un lycaon','un renard|un fennec|un chacal|un coyote',
'un ours brun|un glouton|un blaireau','un panda roux|un raton laveur','un dromadaire|un chameau','un bison|un buffle|un yack|un gnou|un zébu','un phacochère|un sanglier|un cochon','une autruche|un émeu',
'une vache|un taureau|un zébu|un buffle','un âne|un mulet|un poney','un cheval|un poney|un mulet','un lama|un alpaga','un mouton|un bélier|une chèvre','une chèvre|un bouc|un bouquetin|un bélier','un coq|une poule','un dindon|une pintade|un paon','un canard|une oie','un lapin|un lièvre',
'un bouquetin|un mouflon|un bélier','un cerf|un daim|un chevreuil|un élan|un caribou','un renne|un caribou|un élan','un écureuil|un tamia','un hérisson|un porc-épic','un échidné|un porc-épic|un tatou',
'une souris|un rat|une gerbille','un hamster|un cochon d\'Inde|une gerbille|un chinchilla','un furet|une belette|une hermine|un putois|un vison|une mangouste','un chien de prairie|une marmotte|un tamia|un écureuil','un suricate|une mangouste','une loutre|un vison|un ragondin|un castor',
'un phoque|une otarie|un éléphant de mer|un lamantin','un morse|un éléphant de mer','un dauphin|un marsouin','un béluga|un narval','un manchot|un cormoran','une baleine|une orque','un requin|un espadon|un thon',
'un homard|une langouste|une écrevisse|une crevette','une pieuvre|un calamar|une seiche','un poisson-clown|un poisson rouge','une étoile de mer|un oursin|du corail','une méduse|une anémone de mer',
'une grenouille|un crapaud','un crocodile|un alligator','un iguane|un varan|un dragon de Komodo','un gecko|une salamandre|un triton|un axolotl','un caméléon|un iguane',
'un hibou|une chouette','un aigle|un faucon|un vautour','un cygne|une oie','un toucan|un calao','un pélican|un albatros|un marabout','un flamant rose|un ibis','un perroquet|un toucan','un cacatoès|une colombe','un coq|un faisan',
'une abeille|une guêpe|un bourdon|un frelon|une mouche','une sauterelle|un criquet|un grillon|une mante religieuse|une cigale','une araignée|une mygale|une tique','une chenille|un ver à soie|un mille-pattes','une limace|une sangsue|un ver de terre','une coccinelle|un doryphore|un scarabée','une fourmi|un perce-oreille','un scorpion|un perce-oreille',
/* à table */
'une orange|une mandarine|un kaki','une pêche|un abricot|une nectarine','un citron|un citron vert|un coing','des myrtilles|du cassis|des mûres','des framboises|des mûres|des groseilles','une pastèque|un melon','une tomate|un kaki','une grenade|un fruit de la passion','du raisin|des groseilles','un pamplemousse|une orange|une papaye','une pomme|un coing','un kiwi|une figue',
'un brocoli|un chou-fleur|un chou romanesco','un poivron|des piments','un oignon|une échalote','des aubergines|une courgette','des asperges|un poireau','un artichaut|un fenouil','de l\'ail|une échalote',
'des pancakes|des crêpes','un cupcake|un muffin','un cookie|un macaron','une glace|un sorbet','une tarte aux fraises|un fraisier','un cheesecake|un flan|une tarte au citron','un tiramisu|un mille-feuille','du pop-corn|des guimauves|des chips|des biscuits apéritif','un croissant|un pain au chocolat|une brioche','une gaufre|des churros',
'un taco|un burrito|un kebab','un sandwich|un croque-monsieur|un bagel|un hamburger','un hot-dog|un sandwich|des saucisses','des frites|des saucisses|des chips|des pommes de terre','des saucisses|des merguez|du saucisson','un œuf au plat|une omelette|des œufs durs','du fromage|du beurre|du pâté','du pain|une brioche|un pain d\'épices','une pizza|une tarte flambée|une quiche|une galette','des cacahuètes|des noisettes|des noix de cajou|des pois chiches|des dattes|des pistaches','des noix|des noisettes|des marrons|des dattes','des olives|des cornichons|des raisins secs|des tomates cerises','un bretzel|un bagel|des biscuits apéritif','des pâtes|un gratin',
'un café|un cappuccino|un chocolat chaud|un thé','une théière|une bouilloire|une cafetière|une carafe|une cocotte',
/* objets */
'une montre à gousset|un chronomètre|une boussole|un baromètre|une montre|un médaillon','un réveil|un minuteur|un chronomètre|une montre|un pèse-personne','un sablier|un minuteur','une bougie|une lanterne|une veilleuse|un chandelier','une ampoule|une lampe|une lampe de poche|une veilleuse|un néon|un lustre|un projecteur','une poêle|une casserole|un wok|une cocotte','un ventilateur|un lustre|une hélice|un climatiseur','une baignoire|un lavabo|un évier|un jacuzzi|un bidet|un abreuvoir|une pataugeoire','un lit|un canapé|un hamac|un berceau|une chaise longue','une cloche|un gong','un téléphone|un interphone|un talkie-walkie|un télégraphe','une machine à écrire|une caisse enregistreuse|une calculatrice|un ordinateur|un télégraphe','une fourchette|une cuillère|un couteau|une pince à salade|une spatule',
'un jeu d\'échecs|un jeu de dames','un skateboard|une trottinette|une planche de surf|un snowboard','un cerf-volant|un parapente|un parachute|un deltaplane','un billard|une table de ping-pong|un baby-foot','une balle de golf|une balle de ping-pong','un dé|des dominos','un toboggan|un toboggan aquatique',
'des jumelles|une longue-vue|un télescope|des jumelles de théâtre','des écouteurs|un casque audio|un stéthoscope','un chapeau de cow-boy|un sombrero|un chapeau de paille|un haut-de-forme','un diadème|une couronne|un collier|une broche|un bracelet|une barrette|un peigne','une pièce de monnaie|un jeton|une médaille|un médaillon|un lingot|un bouton|une capsule','un micro|un mégaphone|un haut-parleur','un ours en peluche|un lapin en peluche|une poupée|un chien en peluche|une mascotte','un parasol|un parapluie','une épée|un sabre|un couteau|une lance','un crâne|un fossile',
'un cadran solaire|une boussole','un chariot de supermarché|un panier|une poussette','un escalator|un escalier|un tapis roulant|un tunnel','un globe terrestre|une mappemonde|une boule à neige','un pylône électrique|une antenne relais|un derrick|une grue','un tonneau|un bidon|une jarre','une antenne parabolique|un radar|un satellite|un télescope','une bouche d\'incendie|un extincteur|un robinet','une tente|un tipi|une yourte|un chapiteau','un bonhomme de neige|un épouvantail|une statue',
'une guitare|un ukulélé|un banjo|une mandoline','un violon|un violoncelle|une contrebasse','une trompette|un clairon|un cor|un trombone','un accordéon|un bandonéon','un piano|un clavecin|un synthétiseur','un orgue|un clavecin|un synthétiseur','une batterie|des cymbales|un tam-tam|un tambourin|un djembé','un saxophone|une clarinette|un hautbois|un basson',
/* transports */
'une moto|une mobylette|un side-car','un scooter|une mobylette','un pick-up|une camionnette|un 4x4','un camion-citerne|un semi-remorque|une bétonnière','une ambulance|une camionnette|un camping-car','un taxi|une limousine','un tracteur|une moissonneuse-batteuse','une motoneige|un jet-ski|une dameuse|un quad','un tandem|un vélo cargo',
'un TGV|une locomotive|un train à vapeur|un train de marchandises','une locomotive|un wagon|un train de marchandises','un tramway|un trolleybus|un métro|un petit train touristique','un téléphérique|une télécabine|un funiculaire|un télésiège',
'un hélicoptère|un autogire','un hydravion|un canadair|un biplan','des montgolfières|un dirigeable','un parapente|un parachute|un deltaplane|un ULM',
'une barque|un canoë|une pirogue|un kayak|un canot pneumatique|une gondole','un catamaran|un trimaran|un yacht','un voilier|une planche à voile','un sous-marin|un cachalot',
/* lieux et nature */
'un château|un château fort|un palais|un manoir|une forteresse|un donjon|un grand hôtel','un château fort|une prison','une mosquée|un palais|un temple|un minaret','une cathédrale|une église|une abbaye|un monastère|un beffroi|un arc de triomphe','un phare|un sémaphore|un minaret|une tour de contrôle','des moulins à vent|une éolienne|un moulin à eau',
'une cabane dans les arbres|un chalet|un mirador|un refuge de montagne','une ruche|un nichoir|un pigeonnier',
'une piscine|un jacuzzi|un toboggan aquatique|un aquarium|un lac','une grande roue|un carrousel','un labyrinthe|un jardin|un potager','un pont suspendu|une passerelle|un viaduc|une tyrolienne','un jet d\'eau|une fontaine','un feu d\'artifice|une aurore boréale',
'un volcan|une montagne|un incendie de forêt','une cascade|un torrent','un iceberg|un glacier|une banquise','un geyser|une source chaude','un cactus|un aloe vera','des bambous|de la canne à sucre|des roseaux','un bonsaï|un sapin|un saule pleureur',
'un tournesol|un bouton d\'or|un dahlia|un souci','une rose|une pivoine|un camélia|un dahlia|un hibiscus|un œillet|une anémone','des tulipes|des crocus|des coquelicots','un pissenlit|un chardon'];

const SUR_MESURE={
'un cadran solaire':'une plaque d\'égout|un bouclier|une table de jardin|une rose des vents|un gong|une platine vinyle|une poêle',
'un chariot de supermarché':'une cage à oiseaux|une brouette|un barbecue|un fauteuil roulant|un lit à barreaux|une essoreuse à salade|un vélo',
'un panneau stop':'un panneau sens interdit|un feu tricolore|un extincteur|une canette de soda|un camion de pompiers|une boîte aux lettres|un parapluie rouge',
'une cloche':'un gong|un chaudron|un abat-jour|un casque de chevalier|une marmite|un seau renversé|un chapeau',
'un feu d\'artifice':'des étoiles filantes|un feu de camp|des éclairs|une galaxie|des lampions|une comète|des lucioles',
'une cascade':'un barrage|un geyser|un glacier|une avalanche|un nuage|une vague géante|un lac',
'un phare':'un château d\'eau|un clocher|un silo|une cheminée d\'usine|un sucre d\'orge|une fusée|un moulin à vent',
'un toboggan':'une balançoire|un tourniquet|un trampoline|une échelle|une rampe de skate|un pont de singe|une gouttière',
'une baleine':'un sous-marin|un requin|un dauphin|une orque|un voilier|une sirène|un rocher',
'un singe':'un ourson|un koala|un paresseux|un suricate|un raton laveur|une loutre|un écureuil|un panda roux',
'un chien':'un renard|un loup|un agneau|un veau|un lapin|un chat|une chèvre|un poney',
'un serpent':'un lézard|un mille-pattes|une murène|un ver de terre|une salamandre|un collier de perles|un tuyau d\'arrosage|une chenille',
'un lézard':'un serpent|un crocodile|une grenouille|une tortue|un scorpion|une sauterelle|un criquet',
'un chou':'une salade|un artichaut|une rose verte|une endive|un poireau|des épinards|une pastèque',
'un chou romanesco':'un artichaut|un ananas|un fenouil|un sapin miniature|du corail|une pomme de pin|un cactus',
'un champignon':'un parasol|une pomme|un macaron|une tomate|un navet|un pain rond|un chapeau',
'du fromage':'du beurre|une tarte au citron|un flan|une meule de foin|un gâteau au citron|de la cire d\'abeille|une galette',
'du pain':'un cake|un gâteau de Savoie|une éponge|un fromage|un pavé de bois|une part de flan|un quatre-quarts',
'des pâtes':'du riz|une paella|des frites|un couscous|une salade composée|des haricots|des crevettes',
'un café':'un thé|une soupe|un smoothie|un milk-shake|une bière|un verre de lait|une crème caramel',
'une horloge':'une boussole|une assiette|un baromètre|une pièce de monnaie|une roue de vélo|un hublot|une cible',
'un globe terrestre':'un ballon de plage|une boule de bowling|une lampe|un aquarium|une boule de cristal|une montgolfière|une pastèque',
'un escalator':'un tunnel|un métro|un ascenseur|un toboggan|une mine|un couloir d\'hôtel|un train fantôme',
'un pylône électrique':'la tour Eiffel|une grue|un échafaudage|un derrick|des montagnes russes|un phare|une grande roue',
'un tonneau':'une ruche|un seau|un puits|un tambour|un pot de fleurs|une bouée|un panier',
'une antenne parabolique':'un panneau solaire|une éolienne|un château d\'eau|un phare|un parasol|une soucoupe volante|un wok',
'une bouche d\'incendie':'un parcmètre|une boîte aux lettres|une pompe à essence|un cône de chantier|un robot|un lampadaire|une borne kilométrique',
'une tente':'un igloo|une caravane|une cabane|un parachute|une montgolfière|un parapluie|une coccinelle',
'un bonhomme de neige':'un igloo|un ours polaire|un nuage|un manchot|une boule de glace|un mouton|une meringue',
'un cerf-volant':'un frisbee|un drapeau|un perroquet|une montgolfière|un arc-en-ciel|un ballon de baudruche|un poisson volant',
'une épée':'un bouclier|une hache|un arc|une flèche|un casque de chevalier|une armure|un tisonnier',
'un crâne':'un masque de carnaval|un casque de chevalier|un portemanteau|un bois flotté|un rocher|un bouclier|une selle',
'un vélo':'une trottinette|un tricycle|un monocycle|une mobylette|une poussette|un scooter|un fauteuil roulant',
'un tandem':'un tricycle|un vélo cargo|un monocycle|une trottinette|un pousse-pousse|un grand-bi|un pédalo',
'un avion':'un hélicoptère|un drone|une fusée|un dirigeable|un oiseau|une navette spatiale|un TGV',
'un hydravion':'un avion de chasse|un planeur|un avion de ligne|un dirigeable|un hélicoptère|un ULM|un bateau volant',
'un voilier':'un chalutier|un paquebot|un ferry|une péniche|un drakkar|une planche à voile|un pédalo',
'un catamaran':'un chalutier|un paquebot|un hors-bord|une péniche|un pédalo|un ferry|un remorqueur',
'un TGV':'un métro|un tramway|un monorail|un avion|un autocar|un funiculaire|une navette spatiale',
'un sous-marin':'une baleine|un chalutier|un paquebot|un remorqueur|une orque|un requin|un iceberg',
'un manège':'un chapiteau|un lustre|un sapin de Noël|un kiosque|un feu d\'artifice|une soucoupe volante|une pièce montée',
'une grande roue':'une roue de vélo|un moulin à eau|une horloge|un ventilateur|une éolienne|un hula-hoop|une rosace',
'des montagnes russes':'un pont suspendu|un toboggan aquatique|un viaduc|une tyrolienne|un circuit automobile|un échafaudage|une voie ferrée',
'un labyrinthe':'un vignoble|une rizière|une plantation de thé|un terrain de golf|un champ de lavande|un circuit automobile|un champ de maïs',
'un pont suspendu':'un aqueduc|une échelle de corde|une voie ferrée|un ponton|une tyrolienne|un téléphérique|une piste de bowling',
'un jet d\'eau':'un geyser|une cascade|un phare|une fusée|un voilier|une bouche d\'incendie|un nuage',
'un geyser':'un jet d\'eau|un volcan|une tornade|une cascade|un incendie|un nuage|une fusée',
'un iceberg':'un igloo|un nuage|une vague|une montagne|un récif|une baleine|une meringue',
'un cactus':'des cornichons|des concombres|des bambous|des asperges|du corail|des courgettes|des chenilles',
'des bambous':'des poireaux|des asperges|du céleri|des tuyaux|des palmiers|des lianes|des cactus',
'un bonsaï':'un brocoli|un baobab|un palmier|une fougère|un cactus|du persil|un bouquet de fleurs',
'un pissenlit':'une pâquerette|un oursin|un pompon|une fleur de coton|une plume|une marguerite|une boule de neige',
'un volcan':'une tornade|un orage|un geyser|une usine|un terril|un feu de camp|une cheminée',
'une éolienne':'un pylône électrique|un derrick|un château d\'eau|un phare|un ventilateur|une antenne relais|une girafe',
'des moulins à vent':'des phares|des granges|des pigeonniers|des silos|des chalets|des hélicoptères|des épouvantails',
'une ruche':'un nichoir|une boîte aux lettres|un tonneau|un puits|une commode|un composteur|une niche',
'une cabane dans les arbres':'un nichoir|un kiosque|une pagode|un pigeonnier|un bateau pirate|un moulin à eau|un château d\'eau',
'un arc-en-ciel':'une aurore boréale|un éclair|un coucher de soleil|un laser|un feu d\'artifice|une cascade|un drapeau',
'une piscine':'une patinoire|une plage|un port|un camping|un lagon|une fontaine|un terrain de golf',
'un perroquet':'un pigeon|un colibri|un martin-pêcheur|un canari|une grenouille|un caméléon|un pic-vert'};

/* les gages du dernier : [titre, consigne] */
const GAGES=[
['Le mime','Mime trois animaux, sans un bruit. Les autres doivent les deviner.'],
['La photo ratée','Prends la pose la plus ridicule possible : tout le monde te photographie.'],
['Zoom avant','Décris un invité en ne parlant que de ses chaussures. Aux autres de trouver qui c’est.'],
['Gros pixels','Parle comme un robot en panne jusqu’à la prochaine photo.'],
['Le guide du musée','Présente un objet de la pièce comme un chef-d’œuvre inestimable, pendant une minute.'],
['Case par case','Raconte ta journée un seul mot à la fois, en tournant sur toi-même entre chaque mot.'],
['Le photographe','Organise une photo de groupe et place chacun comme tu veux. Sois très exigeant.'],
['Théâtre d’ombres','Avec la lampe de ton téléphone, fais deviner trois animaux en ombres chinoises.'],
['Le sosie','Imite la dernière photo du jeu. Oui, même si c’était un légume.'],
['Le documentaire','Commente ce que fait ton voisin avec la voix d’un documentaire animalier, trente secondes.'],
['Arrêt sur image','Reste figé comme sur une photo jusqu’à ce que quelqu’un réussisse à te faire rire.'],
['Le portraitiste','Fais un cadre avec tes mains et tire le portrait de chaque invité, avec un compliment à chacun.'],
['Puzzle en vrac','Les autres choisissent trois mots. Glisse-les dans une histoire de trente secondes.'],
['Flou artistique','Les yeux fermés, reconnais deux invités rien qu’en touchant leurs mains.']];

/* cinq fausses réponses pour une photo : des leurres sur mesure s'il y en a, sinon des réponses de la même famille */
function leurres(rep,n=5){
  const mel=L=>{L=L.slice();for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
  const non=new Set([rep]);
  for(const g of CONFUS){const L=g.split('|');if(L.includes(rep))for(const x of L)non.add(x)}
  for(const g of GENERIQUES){const[a,b]=g.split('>'),L=b.split('|');if(a===rep)for(const x of L)non.add(x);else if(L.includes(rep))non.add(a)}
  const R=[],prend=L=>{for(const x of mel(L)){if(R.length>=n)break;if(!non.has(x)&&!R.includes(x))R.push(x)}};
  if(SUR_MESURE[rep])prend(SUR_MESURE[rep].split('|'));
  const F=FAMILLES.filter(f=>f[1].split('|').includes(rep)),rayons=new Set(F.map(f=>f[0]));
  prend(F.flatMap(f=>f[1].split('|')));prend(FAMILLES.filter(f=>rayons.has(f[0])).flatMap(f=>f[1].split('|')));prend(FAMILLES.flatMap(f=>f[1].split('|')));return R}
if(typeof module!=='undefined')module.exports={FAMILLES,GENERIQUES,CONFUS,SUR_MESURE,GAGES,leurres};
