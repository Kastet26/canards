/* Le journal télévisé fou : tout ce qui se lit et se dit. À retoucher librement.
   Une dépêche = une rubrique (r), un titre affiché sur le mur d'images (t), sa mention dans le sommaire (s) et trois phrases (p).
   Dans une phrase, {mot d'origine|type} est un mot que la régie peut changer. Les types et leurs listes de mots tout prêts sont dans MOTS.
   Règles d'écriture, pour que n'importe quel mot de la liste tombe juste :
     chose, animal  : avec son article (« un », « une », « des »), jamais après « de » ni « à »
     qui            : une seule personne, sujet de la phrase ou après « avec », « par », « selon », « pour »
     lieu           : avec sa préposition (« dans », « sur », « chez »…)
     verbe          : à l'infinitif (le jeu écrit tout seul « d' » devant une voyelle)
     nombre         : devant un nom au pluriel, sans « de »
     adjectif       : au masculin singulier
     aliment        : avec « du », « de la », « des », jamais après « de »
     phrase         : entre guillemets
   Chaîne, villes et personnes sont inventées. */
window.JOURNAL={
CHAINE:'Télé Canapé',
RUBRIQUES:{
  une:['À LA UNE','#2f6bff'],pol:['POLITIQUE','#3c57e0'],eco:['ÉCONOMIE','#12a7a0'],monde:['MONDE','#3d8bff'],
  sport:['SPORT','#2fb457'],cult:['CULTURE','#a45cf0'],sci:['SCIENCES','#19b6d8'],sante:['SANTÉ','#ef5d8f'],route:['INFO TRAFIC','#f08a24'],conso:['VIE PRATIQUE','#e9a91c'],people:['CARNET MONDAIN','#f062b6'],
  cuisine:['LA RECETTE','#e8743b'],horo:['HOROSCOPE','#8f6cf0'],
  inso:['INSOLITE','#ff8a2b'],pub:['PUBLICITÉ','#d9a400'],faits:['FAITS DIVERS','#e5484d'],meteo:['MÉTÉO','#35a8ff'],
  debut:['LE JOURNAL','#2f6bff'],fin:['LE JOURNAL','#2f6bff']},
/* composition d'un journal : une dépêche par groupe, dans cet ordre (le journal court saute le deuxième) */
GROUPES:[['une','pol','eco','monde'],['sport','cult','sci','sante','route','conso','people','cuisine','horo'],['inso','faits','pub'],['meteo']],

MOTS:{
chose:{aide:'une chose, avec « un », « une » ou « des »',L:['un hippopotame gonflable','une raclette géante','des chaussettes sales','un slip de bain','une brosse à dents','un nain de jardin','des pantoufles','une trottinette','un camembert','une perruque','un tuba','des confettis','une boule à facettes','une bouillotte','un grille-pain','des paillettes','un canard en plastique','une saucisse','un pyjama licorne','une tondeuse à gazon','un coussin péteur','des lunettes de piscine','un accordéon','une fausse moustache','un bonnet de bain','une chaussette orpheline','un sapin de Noël','des guirlandes','un déguisement de banane','une cuillère en bois','un doudou','un ballon de baudruche','une pizza quatre fromages','des bigoudis','un château gonflable','une bouée canard','un râteau','des moufles','une télécommande','un pot de cornichons']},
animal:{aide:'un animal, avec « un » ou « une »',L:['un poney','une poule','un hamster','un lama','une chèvre','un pingouin','une limace','un flamant rose','un caniche','une vache','un hérisson','un paresseux','une mouette','un cochon d\'Inde','un dindon','une girafe','un escargot','un blaireau','une otarie','un chaton','un crocodile','une grenouille','un poisson rouge','une marmotte','un perroquet','un raton laveur','une autruche','un bouledogue','un kangourou','une coccinelle','un mammouth','un castor','un yack','une pieuvre','un moustique','un ouistiti']},
lieu:{aide:'un endroit, avec « dans », « sur », « chez »…',L:['dans la baignoire','sous le canapé','chez mamie','au fond du jardin','dans le frigo','sur le toit','à la piscine municipale','dans un igloo','chez le coiffeur','dans les toilettes','sur un pédalo','au rayon surgelés','dans la cabane du jardin','sur la Lune','à la cantine','dans un château gonflable','sous la table','dans le garage','au camping','dans l\'ascenseur','sur un trampoline','à la boulangerie','dans une grotte','au sommet d\'un sapin','dans la niche du chien','sur le périphérique','chez le dentiste','dans le bac à sable','à la fête foraine','dans la machine à laver','au fond de la piscine','sur un télésiège','dans le placard à balais','derrière le canapé','dans une cabine d\'essayage','sur un rond-point']},
qui:{aide:'quelqu\'un : un personnage, un métier, un invité…',L:['le Père Noël','un dentiste','ma belle-mère','un pirate','le chat du voisin','une mamie en trottinette','un plombier','la maîtresse','un clown','un ninja','le facteur','Tonton','un vampire végétarien','une licorne','un bébé','le voisin du dessus','un moniteur de ski','une sorcière','un chevalier','un fantôme timide','un dinosaure','un cow-boy','une championne de pétanque','le lapin de Pâques','un extraterrestre','un lutin','Papy','un yéti','une danseuse étoile','un robot aspirateur','le prof de maths','un magicien','une astronaute','un bonhomme de neige','la petite souris','un homme des cavernes']},
verbe:{aide:'une action, à l\'infinitif : « danser la polka »',L:['danser la polka','éplucher des carottes','faire la sieste','chanter sous la douche','tricoter une écharpe','faire des roulades','manger des chips','imiter la poule','repasser ses chaussettes','faire du pédalo','jouer du pipeau','compter les moutons','se déguiser en banane','ronfler très fort','faire des bisous','courir en pantoufles','arroser les plantes','cuisiner des crêpes','sauter dans les flaques','se gratter le nez','faire le poirier','danser la macarena','chatouiller son voisin','parler aux pigeons','marcher à reculons','jongler avec des œufs','faire des bulles','aboyer','plier du linge','chanter « Petit Papa Noël »','faire du hula-hoop','bouder','dormir debout','ranger sa chambre','gonfler des ballons','se rouler dans l\'herbe']},
nombre:{aide:'un nombre',L:['trois','sept','douze','dix-sept','quarante-deux','cent un','trois cents','mille','neuf mille','quatre-vingt-dix-neuf','zéro','deux virgule cinq','cent mille','presque huit','au moins mille','cinquante-douze','onze mille','six','deux','quatre cent quatre','trente-douze mille','à peu près quatre','exactement treize','soixante-dix-sept']},
adjectif:{aide:'un adjectif : « poilu », « gluant »…',L:['moelleux','poilu','gluant','fluo','minuscule','gigantesque','parfumé','chatouilleux','grognon','baveux','frisé','croustillant','ramollo','tout nu','pailleté','ridicule','dodu','mouillé','radioactif','timide','explosif','à pois','en chocolat','invisible','rose bonbon','congelé','rebondissant','ronchon','collant','tout mou','électrique','périmé','enrhumé','magique','fripé','en pyjama']},
aliment:{aide:'quelque chose qui se mange, avec « du », « de la », « des »',L:['de la tartiflette','des cornichons','du flan','de la purée','des raviolis','du fromage qui pue','des chips','de la choucroute','des bonbons','du boudin','de la soupe aux choux','des épinards','du chocolat','des coquillettes','de la raclette','des sardines','du gratin dauphinois','de la barbe à papa','des crêpes','du saucisson','des brocolis','de la mayonnaise','des nuggets','du camembert','des choux de Bruxelles','de la confiture','des escargots','du pain d\'épices','des frites','de la bûche de Noël','des huîtres','du pop-corn']},
phrase:{aide:'une petite phrase, ce que tu veux',L:['J\'ai faim','C\'est pas moi, c\'est le chat','Vive les frites !','Je veux ma maman','On mange quand ?','Il est où, mon doudou ?','Même pas mal','C\'est qui le patron ?','J\'ai oublié mon pantalon','Tout le monde à la sieste !','Ça sent le fromage','Je préfère les coquillettes','Poussez-vous, j\'arrive','C\'était mieux avant','Qui a pété ?','J\'ai rien compris','Saperlipopette !','Encore une part de bûche !','Je suis une licorne','Passe-moi le sel','Atchoum !','Youpi, c\'est les vacances','Maman, j\'ai fini !','Ça gratte','Tais-toi et danse','Joyeux Noël à mon poisson rouge','Je boude','Il fait trop chaud pour travailler','Abracadabra','Je vais le dire à ma mère']}
},

/* la première phrase du journal ({HEURE} = l'heure qu'il est, {SOMMAIRE} = les titres) et la dernière */
DEBUTS:[
  'Mesdames et messieurs, {SALUT}. Il est {HEURE} et vous regardez Télé Canapé, en direct, {depuis le salon|lieu}.',
  'Madame, monsieur, {SALUT}. Il est {HEURE}, bienvenue sur Télé Canapé, la seule chaîne présentée par {un vrai journaliste|qui}.',
  '{SALUT_M} à tous. Il est {HEURE}, voici le journal de Télé Canapé, que vous regardez sans doute {dans votre salon|lieu}.'],
/* le duplex : la phrase du présentateur qui passe l'antenne à un invité ({NOM} = son prénom, {LIEU} = d'où il parle), puis le merci du retour.
   « reporter » se dit pareil pour tout le monde. */
DUPLEX:[
  'Pour en savoir plus, nous retrouvons tout de suite notre reporter, {NOM}, en direct {LIEU}. {NOM}, c\'est à vous !',
  'Notre reporter, {NOM}, est sur place, en direct {LIEU}. {NOM}, vous nous entendez ?',
  'On me dit dans l\'oreillette que notre reporter, {NOM}, est en duplex {LIEU}, avec des informations exclusives. {NOM}, on vous écoute.',
  'Sur ce dossier brûlant, direction le terrain : notre reporter, {NOM}, nous attend en direct {LIEU}. À vous, {NOM} !'],
LIEUX_DUPLEX:['de la cuisine','du canapé','du couloir','du balcon','de la salle de bains','du garage','du fond du jardin','de sous la table','du frigo','de la cave','du grenier','de la buanderie'],
MERCIS:['Merci {NOM}.','Merci {NOM}, et couvrez-vous bien.','Merci {NOM}, rentrez vite au chaud.','Merci {NOM} pour ce reportage… étonnant.','Merci {NOM}. Quel courage.'],
SOMMAIRE:'Au sommaire de cette édition : {SOMMAIRE} et, bien sûr, la météo.',
FINS:[
  'C\'est la fin de ce journal. Merci de votre fidélité, et surtout, n\'oubliez pas : « {Couvrez-vous bien|phrase} ».',
  'Ce journal est terminé. Restez avec nous : dans un instant, {un grand chef|qui} vous apprendra à {réussir la mayonnaise|verbe}.',
  'Voilà, c\'est tout pour aujourd\'hui. Je vous souhaite une excellente soirée, {à la maison|lieu}, avec {un bon film|chose}.',
  'Merci d\'avoir suivi ce journal. Tout de suite, votre grand film : l\'histoire vraie d\'un homme {courageux|adjectif} qui rêvait de {traverser l\'océan|verbe}.'],

DEPECHES:[
/* ---------- à la une, politique, économie, monde ---------- */
{r:'une',t:'Grève surprise',s:'une grève surprise',p:[
  'Grève surprise ce matin : {le facteur|qui} refuse de travailler tant qu\'il n\'aura pas reçu {une augmentation|chose}.',
  'Les grévistes réclament aussi le droit de {faire une pause|verbe} pendant les heures de bureau.',
  'Les discussions reprendront demain {dans une salle des fêtes|lieu}, où l\'on servira {du café|aliment} à volonté.']},
{r:'pol',t:'Inauguration à Saint-Glinglin',s:'une inauguration très attendue',p:[
  'Le maire de Saint-Glinglin a inauguré ce matin {une piscine municipale|chose} devant {deux cents|nombre} habitants émus.',
  'Pour couper le ruban, il a dû {monter sur une chaise|verbe}, sous les applaudissements.',
  'La cérémonie s\'est terminée {à la salle polyvalente|lieu}, autour d\'un buffet où l\'on a servi {des petits fours|aliment}.']},
{r:'pol',t:'Une nouvelle loi',s:'une loi qui va changer nos matins',p:[
  'Les députés ont voté cette nuit une loi qui oblige chaque citoyen à {dire bonjour|verbe} avant huit heures du matin.',
  'Les contrevenants devront offrir {un bouquet de fleurs|chose} à leur voisin de palier.',
  '« {C\'est une grande avancée|phrase} », a déclaré la ministre du Temps libre, Josiane Pamplemousse.']},
{r:'eco',t:'Les prix s\'envolent',s:'les prix qui s\'envolent',p:[
  'Mauvaise nouvelle pour le porte-monnaie : le prix de la baguette atteint désormais {deux|nombre} euros.',
  'Pour faire des économies, les experts conseillent de {manger des pâtes|verbe} un jour sur deux.',
  'Certains commerçants acceptent déjà d\'être payés avec {un poulet|animal} ou avec {des timbres|chose}.']},
{r:'eco',t:'Le succès de l\'année',s:'une entreprise qui cartonne',p:[
  'C\'est le succès de l\'année : une petite entreprise de Perpète-les-Bains vend {des parapluies|chose} dans le monde entier.',
  'Son patron a eu l\'idée en regardant {un écureuil|animal} par la fenêtre de son bureau.',
  'L\'usine tourne jour et nuit et embauche {trois cents|nombre} personnes capables de {porter des cartons|verbe}.']},
{r:'une',t:'C\'est la rentrée',s:'la rentrée des classes',p:[
  'C\'est la rentrée : cette année, chaque élève devra apporter {une trousse|chose} et savoir {compter jusqu\'à cent|verbe}.',
  'La cantine promet des menus équilibrés, avec {des haricots verts|aliment} à tous les repas.',
  'Quant à la récréation, elle aura désormais lieu {dans la cour|lieu} et sera surveillée par {la directrice|qui}.']},
{r:'pol',t:'Un ministre à la ferme',s:'un ministre à la ferme',p:[
  'En visite officielle dans une ferme, le ministre des Loisirs, Gontran Guimauve, a serré la patte à {une vache|animal}.',
  'Il a ensuite promis aux agriculteurs de leur offrir {un tracteur neuf|chose} avant la fin de l\'année.',
  'Il est reparti sous les vivats, après avoir tenté de {traire une chèvre|verbe} devant les caméras.']},
{r:'une',t:'Départs en vacances',s:'les grands départs en vacances',p:[
  'Grand week-end de départs : {neuf|nombre} vacanciers sur dix ont choisi de passer leurs congés {à la mer|lieu}.',
  'Dans les valises, on trouve cette année {un maillot de bain|chose} et, plus surprenant, {du saucisson|aliment}.',
  'Notre spécialiste, Castor Prudent, conseille de partir très tôt et de {faire une pause|verbe} toutes les deux heures.']},
{r:'monde',t:'Sommet pour la planète',s:'un sommet pour la planète',p:[
  'Les dirigeants du monde entier se sont réunis {dans un grand palais|lieu} pour sauver la planète.',
  'Après {douze|nombre} heures de discussion, ils ont décidé de {planter des arbres|verbe}, tous ensemble, dès lundi.',
  'La photo officielle a été gâchée par {un photographe|qui}, qui passait par là avec {un escabeau|chose}.']},
{r:'monde',t:'Mariage au royaume de Tralalie',s:'un mariage princier',p:[
  'Le royaume de Tralalie est en fête : la princesse Cunégonde a épousé hier {un jeune boulanger|qui}, rencontré {dans un ascenseur|lieu}.',
  'Le marié portait un costume {élégant|adjectif} et tenait {un bouquet de roses|chose}.',
  'Les {mille|nombre} invités ont dégusté {du homard|aliment} jusqu\'au bout de la nuit.']},
{r:'eco',t:'Le métier qui recrute',s:'le métier qui recrute',p:[
  'Bonne nouvelle pour l\'emploi : le pays manque cruellement de gens capables de {réparer les ascenseurs|verbe}.',
  'Le salaire est alléchant : {trois mille|nombre} euros par mois, plus {une voiture de fonction|chose}.',
  'Pour postuler, il suffit de se présenter demain matin {à la mairie|lieu}, avec une lettre de motivation.']},
{r:'une',t:'Le grand recensement',s:'les chiffres du recensement',p:[
  'Les chiffres du grand recensement sont tombés : le pays compte désormais {trente mille|nombre} boulangeries et presque autant de coiffeurs.',
  'Plus étonnant : un foyer sur deux possède {un chat|animal}, et un sur trois {une machine à café|chose}.',
  'L\'habitant moyen déclare enfin passer deux heures par jour à {regarder la télévision|verbe}.']},
{r:'pol',t:'Conseil municipal agité',s:'un conseil municipal agité',p:[
  'Séance agitée hier soir au conseil municipal de Trifouillis-les-Oies : {le maire|qui} a quitté la salle en claquant la porte.',
  'L\'opposition lui reprochait d\'avoir dépensé tout le budget pour acheter {un rond-point|chose}.',
  '« {Je ne regrette rien|phrase} », a-t-il lancé avant d\'aller bouder {dans sa voiture|lieu}.']},
{r:'une',t:'Changement d\'heure',s:'le changement d\'heure',p:[
  'N\'oubliez pas : cette nuit, à trois heures précises, tout le monde devra {reculer sa montre|verbe}.',
  'Selon {un grand horloger|qui}, ce changement permet à chacun de gagner {une heure de sommeil|chose}.',
  'En cas de doute, le plus simple reste de garder {un réveil|chose} {sous son oreiller|lieu}.']},
/* ---------- sport, culture, sciences, santé, trafic, vie pratique, carnet mondain ---------- */
{r:'sport',t:'Finale historique',s:'une finale historique',p:[
  'Exploit hier soir : l\'équipe de Bourg-la-Patate a remporté la finale par {trois|nombre} buts à zéro.',
  'Le but de la victoire a été marqué à la dernière seconde par {le gardien de but|qui}.',
  'Pour fêter le titre, les joueurs ont promis de {traverser la ville en bus|verbe} avec {un drapeau|chose}.']},
{r:'sport',t:'Le Tour dans la montagne',s:'une étape de montagne mouvementée',p:[
  'Étape de montagne mouvementée sur le Tour : le maillot jaune a dû s\'arrêter pour laisser passer {un mouton|animal}.',
  'Il a finalement franchi la ligne en tête, juché sur {un vélo de course|chose}.',
  'À l\'arrivée, il a confié aux journalistes : « {J\'ai tout donné|phrase} ».']},
{r:'sport',t:'Nouvelle épreuve aux Jeux',s:'une nouvelle épreuve aux Jeux',p:[
  'Une nouvelle épreuve fait son entrée aux prochains Jeux : il faudra {courir cent mètres|verbe} le plus vite possible.',
  'Les athlètes s\'entraînent déjà {dans un gymnase|lieu}, {six|nombre} heures par jour.',
  'Seul équipement autorisé : {un short|chose}. Le casque, lui, reste obligatoire.']},
{r:'sport',t:'Un record tombe',s:'un record incroyable',p:[
  'Incroyable record ce week-end : {une retraitée|qui} a réussi à {courir|verbe} pendant {onze|nombre} heures sans s\'arrêter.',
  'L\'entraînement s\'est déroulé tout l\'hiver {dans un gymnase|lieu}, à l\'abri des regards.',
  'Le secret de cette forme olympique : {des pâtes|aliment} à chaque repas.']},
{r:'cult',t:'Le film de l\'année',s:'le film de l\'année',p:[
  'C\'est le film de l\'année : l\'histoire d\'un détective {courageux|adjectif} qui doit retrouver {un collier de diamants|chose}.',
  'Le tournage a duré deux ans et s\'est déroulé entièrement {dans le désert|lieu}.',
  'La critique est unanime : « {C\'est un chef-d\'œuvre|phrase} ».']},
{r:'cult',t:'L\'exposition événement',s:'une exposition événement',p:[
  'Le musée de Villeneuve-les-Pantoufles expose pour la première fois {un tableau|chose} vieux de {quatre cents|nombre} ans.',
  'L\'œuvre représente {une jeune femme|qui} en train de {jouer de la harpe|verbe}.',
  'Les visiteurs sont priés de ne rien toucher et de ne pas manger {des chips|aliment} dans les salles.']},
{r:'cult',t:'Le tube de l\'été',s:'le tube de l\'été',p:[
  'Vous n\'y échapperez pas : le tube de l\'été s\'intitule « {Mon amour|phrase} » et il passe déjà partout.',
  'Son interprète, Dédé Cornichon, l\'a composé en une seule nuit, {dans sa cuisine|lieu}.',
  'Le clip, où l\'on voit {un cheval|animal} en train de {danser|verbe}, a déjà été vu des millions de fois.']},
{r:'sci',t:'Une nouvelle planète',s:'une planète toute neuve',p:[
  'Les astronomes sont formels : une nouvelle planète vient d\'être découverte, à {trois|nombre} années-lumière de la Terre.',
  'Sur les premières images, on distingue nettement {un volcan|chose} et, plus étrange, {un dromadaire|animal}.',
  'Une fusée partira l\'an prochain, avec à son bord {un astronaute expérimenté|qui}.']},
{r:'sci',t:'Le robot du professeur Lunette',s:'un robot révolutionnaire',p:[
  'Le professeur Hippolyte Lunette vient d\'inventer un robot {intelligent|adjectif}, capable de {passer l\'aspirateur|verbe} tout seul.',
  'Seul défaut de la machine : elle tombe en panne dès qu\'elle croise {un chat|animal}.',
  'Elle sera en vente dès Noël, au prix de {neuf cents|nombre} euros.']},
{r:'sci',t:'Un dinosaure sous le parking',s:'un dinosaure retrouvé',p:[
  'Des archéologues ont mis au jour, {sous un parking|lieu}, le squelette complet d\'un dinosaure {géant|adjectif}.',
  'D\'après les savants, l\'animal mangeait {des fougères|aliment} et dormait vingt heures par jour.',
  'Il aurait disparu il y a des millions d\'années, après une dispute avec {un tyrannosaure|animal}.']},
{r:'sante',t:'Le conseil forme',s:'le conseil forme du jour',p:[
  'Le conseil forme du jour : pour garder la pêche, les spécialistes recommandent de {marcher une demi-heure|verbe} chaque matin.',
  'Il faut aussi penser à manger {des légumes|aliment} et à dormir avec {un bon oreiller|chose}.',
  'Et en cas de coup de mou, n\'hésitez pas à demander conseil à {votre médecin|qui}.']},
{r:'route',t:'Bouchon monstre',s:'un bouchon monstre',p:[
  'Info trafic : un bouchon de {douze|nombre} kilomètres s\'est formé sur l\'autoroute, provoqué par {un camion en panne|chose}.',
  'Pour patienter, certains automobilistes sont descendus {jouer aux cartes|verbe} sur la bande d\'arrêt d\'urgence.',
  'La gendarmerie conseille de faire un détour et de passer {par la forêt|lieu}.']},
{r:'conso',t:'La recette du chef',s:'la recette du chef',p:[
  'La recette du jour nous vient du chef Marcel Fricassée : pour quatre personnes, il vous faut {des œufs|aliment} et {un saladier|chose}.',
  'Mélangez bien, puis laissez reposer {dans le réfrigérateur|lieu} pendant {deux|nombre} heures.',
  'Le secret du chef : juste avant de servir, il ne faut surtout pas oublier de {saler|verbe}.']},
{r:'conso',t:'Le jouet de l\'année',s:'le jouet que tout le monde s\'arrache',p:[
  'C\'est le jouet que tous les enfants réclament cette année : {une peluche|chose} qui sait {chanter des comptines|verbe}.',
  'Les magasins sont dévalisés et certains parents font la queue depuis {trois|nombre} jours {devant les grands magasins|lieu}.',
  'Le fabricant présente ses excuses et promet une nouvelle livraison, assurée par {un transporteur spécial|qui}.']},
{r:'people',t:'Carnet rose',s:'un heureux événement',p:[
  'Carnet rose : la chanteuse Jessica Paillette et {son mari|qui} annoncent la naissance de leur premier enfant.',
  'Le bébé pèse trois kilos et, d\'après ses parents, il sait déjà {faire des sourires|verbe}.',
  'Sa chambre, décorée avec {des nuages|chose}, se trouve {au dernier étage de la villa|lieu}.']},
{r:'people',t:'Le secret de Rodolphe Pistache',s:'le secret de forme d\'une vedette',p:[
  'L\'acteur Rodolphe Pistache révèle enfin le secret de sa forme : {de la soupe|aliment} à tous les repas.',
  'Il commence chaque journée par {un grand verre d\'eau|chose}, puis il part {courir dans la forêt|verbe}.',
  'Résultat : à cinquante ans, il se sent {jeune|adjectif} et vient de tourner {trois|nombre} films d\'affilée.']},
/* ---------- insolite, faits divers ---------- */
{r:'inso',t:'Un animal très bavard',s:'un animal très bavard',p:[
  'Insolite : à Chaussette-sur-Loire, {un perroquet|animal} a appris tout seul à {réciter l\'alphabet|verbe}.',
  'Son propriétaire l\'a découvert en rentrant du travail : la bête l\'attendait {sur le canapé|lieu}.',
  'Depuis, l\'animal répète du matin au soir : « {Bonjour, ça va ?|phrase} ».']},
{r:'inso',t:'Dans le livre des records',s:'un record du monde',p:[
  'Un habitant de Raclette-les-Bains entre dans le livre des records : il a fabriqué {une pizza|chose} de {douze|nombre} mètres de long.',
  'Il lui a fallu deux ans de travail et un sacré coup de main, donné par {son beau-frère|qui}.',
  'Son prochain défi, encore plus fou : {traverser la Manche à la nage|verbe}.']},
{r:'faits',t:'Cambriolage raté',s:'un cambriolage raté',p:[
  'Cambriolage raté cette nuit dans une bijouterie : le voleur a emporté {une montre|chose}, puis il s\'est endormi {dans sa voiture|lieu}.',
  'Il a été réveillé par {un policier|qui}, qui lui a gentiment demandé de {lever les mains|verbe}.',
  'Pour sa défense, il a simplement déclaré : « {Je passais par là|phrase} ».']},
{r:'faits',t:'Sauvetage périlleux',s:'un sauvetage périlleux',p:[
  'Les pompiers sont intervenus ce matin pour secourir {un chat|animal} coincé {en haut d\'un arbre|lieu}.',
  'Il a fallu {quatre|nombre} heures d\'efforts et {une grande échelle|chose} pour le faire descendre.',
  'L\'animal va bien. À peine sauvé, il est reparti {se promener sur les toits|verbe}.']},
{r:'inso',t:'Aux objets trouvés',s:'une drôle de trouvaille',p:[
  'Drôle de trouvaille au bureau des objets trouvés : quelqu\'un a oublié {une valise|chose} dans le train de huit heures.',
  'À l\'intérieur, les employés ont découvert {un hamster|animal} et {du jambon|aliment}.',
  'Le propriétaire peut venir récupérer son bien : il lui suffira de {montrer ses papiers|verbe}.']},
{r:'faits',t:'Panne géante',s:'une panne géante',p:[
  'Panne d\'électricité géante hier soir : tout un quartier est resté dans le noir pendant {trois|nombre} heures.',
  'Le coupable a été retrouvé {dans le transformateur|lieu} : c\'est {un écureuil|animal}, qui grignotait les câbles.',
  'Les habitants ont gardé le sourire et en ont profité pour {dîner aux chandelles|verbe}.']},
{r:'inso',t:'Le concours de Pétaouchnok',s:'un concours pas comme les autres',p:[
  'Comme chaque année, le village de Pétaouchnok organisait son célèbre concours : il fallait {lancer une bûche|verbe} le plus loin possible.',
  'La gagnante, âgée de {quatre-vingt-douze|nombre} ans, repart avec {un jambon|chose}.',
  '« {Je m\'entraîne depuis toute petite|phrase} », a-t-elle confié à notre micro.']},
{r:'faits',t:'Évasion au zoo',s:'une évasion au zoo',p:[
  'Alerte au zoo de Saint-Canapé : {un kangourou|animal} s\'est échappé cette nuit en profitant d\'une porte mal fermée.',
  'Il a été aperçu ce matin {devant la boulangerie|lieu}, où il essayait de {grimper sur un banc|verbe}.',
  'Les gardiens espèrent l\'attirer avec {des carottes|aliment}. La population est invitée à rester calme.']},
{r:'inso',t:'Un mariage au sommet',s:'un mariage au sommet',p:[
  'Mariage insolite ce week-end : les fiancés se sont dit oui {en haut d\'une montagne|lieu}, devant {quarante|nombre} invités essoufflés.',
  'Les alliances étaient portées par {un petit garçon|qui}, qui les avait cachées dans {un coussin brodé|chose}.',
  'Tradition oblige, la fête s\'est terminée quand tout le monde s\'est mis à {danser la valse|verbe}.']},
{r:'faits',t:'Le mystère des nains de jardin',s:'un mystérieux voleur',p:[
  'Mystère à Bourg-la-Patate : depuis un mois, quelqu\'un vole chaque nuit {des nains de jardin|chose}.',
  'Les gendarmes soupçonnent {un collectionneur|qui}, aperçu plusieurs fois {près du cimetière|lieu}.',
  'Chaque nuit, les habitants montent la garde avec {une lampe de poche|chose} et {du café bien chaud|aliment}.']},
{r:'inso',t:'La doyenne fête ses bougies',s:'l\'anniversaire de la doyenne',p:[
  'Joyeux anniversaire à la doyenne du département, qui a soufflé hier ses {cent dix|nombre} bougies.',
  'Le secret de sa longévité ? Chaque matin, depuis toujours, elle prend le temps de {boire une tisane|verbe}.',
  'Et elle ne se couche jamais sans avoir mangé {du chocolat|aliment}, avec {son vieux chat|animal} sur les genoux.']},
{r:'faits',t:'Le distributeur devient fou',s:'un distributeur devenu fou',p:[
  'Scène étonnante hier devant une banque : au lieu de billets, le distributeur s\'est mis à cracher {des confettis|chose}.',
  'Les passants, ravis, en ont profité pour {remplir leurs poches|verbe}.',
  'Le directeur de la banque, {furieux|adjectif}, a dû faire venir {un réparateur|qui} en urgence.']},
/* ---------- météo ---------- */
{r:'meteo',t:'Pluie sur le Nord',s:'',p:[
  'La météo : demain, attention, il tombera {des cordes|chose} sur toute la moitié nord du pays.',
  'Les températures ne dépasseront pas {douze|nombre} degrés. Pensez à sortir avec {un parapluie|chose}.',
  'Dans le Sud, en revanche, grand soleil : un temps idéal pour {pique-niquer|verbe}.']},
{r:'meteo',t:'Vent glacial',s:'',p:[
  'La météo de demain : un vent {glacial|adjectif} soufflera toute la journée sur les côtes.',
  'Notre conseil : restez {à la maison|lieu} et préparez-vous {un chocolat chaud|chose}.',
  'Le soleil reviendra dimanche, vers {quinze|nombre} heures, mais seulement pour ceux qui auront été sages.']},
{r:'meteo',t:'Alerte aux orages',s:'',p:[
  'Alerte orange aux orages ce soir : on attend des grêlons gros comme {des balles de golf|chose}.',
  'Les autorités recommandent de rentrer les voitures et de ne surtout pas {sortir le chien|verbe}.',
  'Le calme reviendra dans la nuit. Demain matin, vous pourrez admirer {un arc-en-ciel|chose} {au-dessus des collines|lieu}.']},
{r:'meteo',t:'Canicule',s:'',p:[
  'Canicule : il fera demain jusqu\'à {quarante|nombre} degrés à l\'ombre.',
  'Pour vous rafraîchir, pensez à boire beaucoup d\'eau et à manger {de la pastèque|aliment}.',
  'Les plus courageux pourront toujours {plonger dans la piscine|verbe} avec {le maître-nageur|qui}.']},
{r:'meteo',t:'Première neige',s:'',p:[
  'Première neige de la saison : il est tombé cette nuit {vingt|nombre} centimètres sur les massifs.',
  'Les enfants sont ravis : ils ont déjà construit {un bonhomme de neige|chose} {devant l\'école|lieu}.',
  'Sur les routes, prudence : les gendarmes conseillent de rouler doucement et de ne surtout pas {freiner d\'un coup|verbe}.']},
{r:'meteo',t:'Brouillard',s:'',p:[
  'Brouillard {épais|adjectif} demain matin sur tout le pays : on n\'y verra pas à {trois|nombre} mètres.',
  'Si vous devez sortir, prenez une lampe et suivez {un guide|qui} sans le lâcher d\'une semelle.',
  'Le brouillard se lèvera vers midi et laissera place à {un beau soleil|chose}.']},
{r:'meteo',t:'Le bulletin des plages',s:'',p:[
  'Le bulletin des plages : la mer sera calme et l\'eau à {vingt-deux|nombre} degrés.',
  'Attention toutefois : {une méduse|animal} a été signalée tout près du bord.',
  'N\'oubliez pas la crème solaire, le chapeau et, bien sûr, {des tongs|chose}.']},
{r:'meteo',t:'Le printemps arrive',s:'',p:[
  'Demain, c\'est le printemps : les oiseaux chantent, les fleurs poussent et {le jardinier|qui} sort enfin de chez lui.',
  'C\'est le moment idéal pour {jardiner|verbe} ou pour planter {des tomates|chose}.',
  'Attention tout de même au pollen : au premier éternuement, réfugiez-vous {à l\'intérieur|lieu}.']},
{r:'meteo',t:'Avis de tempête',s:'',p:[
  'Avis de tempête cette nuit sur le littoral, avec des rafales à {cent vingt|nombre} kilomètres à l\'heure.',
  'Le vent a tout emporté sur son passage : des tuiles, des poubelles et même {un trampoline|chose}.',
  'Les pêcheurs sont restés à quai et en ont profité pour {réparer leurs filets|verbe}.']},
{r:'meteo',t:'La météo du week-end',s:'',p:[
  'La météo du week-end : samedi, le ciel sera {gris|adjectif}, avec quelques gouttes en fin de journée.',
  'Dimanche, en revanche, il fera un temps à {se promener en forêt|verbe}.',
  'Et lundi, surprise : les spécialistes annoncent {une belle éclaircie|chose}, visible surtout {dans l\'Est|lieu}.']},
/* ----- ajoutées le 25/12 : page de pub, horoscope, recette, et quelques sujets de plus ----- */
{r:'pub',t:'Page de publicité',s:'une page de publicité',p:[
  'Et maintenant, une page de publicité. Fatigué de {faire la vaisselle|verbe} ? Découvrez le tout nouveau Robot-Canapé 3000.',
  'Il fait tout à votre place, et il est livré avec {une télécommande|chose}.',
  'Robot-Canapé 3000 : seulement {neuf|nombre} euros par mois. Comme dirait {ma grand-mère|qui} : « {Ça change la vie|phrase} ».']},
{r:'pub',t:'Page de publicité',s:'un peu de réclame',p:[
  'Publicité. Découvrez Brise du Salon, le premier parfum fabriqué avec {de la vanille|aliment}.',
  'Porté chaque matin par {un prince charmant|qui}, il rend aussitôt {irrésistible|adjectif}.',
  'Brise du Salon, en vente {dans toutes les parfumeries|lieu}. Ne pas avaler.']},
{r:'pub',t:'Page de publicité',s:'une promotion exceptionnelle',p:[
  'Publicité. Cette semaine seulement, promotion exceptionnelle dans votre magasin : {un aspirateur|chose} acheté, {un poisson rouge|animal} offert.',
  'Dépêchez-vous : il n\'en reste que {trois|nombre} exemplaires, rangés {au fond du magasin|lieu}.',
  'Offre réservée aux clients capables de {chanter à la caisse|verbe}.']},
{r:'pub',t:'Page de publicité',s:'un message de notre partenaire',p:[
  'Ce journal vous est offert par Croustibulle, les céréales qui contiennent {du chocolat|aliment} et {des vitamines|aliment}.',
  'Dans chaque paquet, un cadeau à collectionner : {une figurine|chose}.',
  'Croustibulle, approuvé par {un champion olympique|qui} : « {Je ne mange que ça|phrase} ».']},
{r:'horo',t:'L\'horoscope',s:'votre horoscope',p:[
  'L\'horoscope du jour. Béliers : une rencontre inattendue vous attend {dans l\'ascenseur|lieu}. Souriez.',
  'Taureaux : c\'est la journée idéale pour {demander une augmentation|verbe}. Évitez simplement de porter du jaune.',
  'Gémeaux : méfiez-vous, {un inconnu|qui} vous observe en mangeant {des cacahuètes|aliment}.']},
{r:'horo',t:'L\'horoscope',s:'votre horoscope',p:[
  'L\'horoscope. Cancers : les astres vous conseillent de {rester au lit|verbe} jusqu\'à jeudi.',
  'Lions : vous croiserez aujourd\'hui {sept|nombre} personnes importantes. Dites bonjour à toutes.',
  'Vierges : une surprise vous attend ce soir. Indice : c\'est {un colis|chose}, et c\'est {lourd|adjectif}.']},
{r:'horo',t:'L\'horoscope',s:'votre horoscope',p:[
  'L\'horoscope. Balances : ce soir, quelqu\'un vous offrira {des fleurs|chose}. Faites semblant d\'être surpris.',
  'Scorpions : {un vieil ami|qui} vous proposera de {partir en week-end|verbe}. Refusez poliment.',
  'Sagittaires : rien à signaler. Enfin si : vous serez {fatigué|adjectif} toute la journée.']},
{r:'cuisine',t:'La recette du jour',s:'la recette du chef',p:[
  'La recette du jour, par notre chef : commencez par faire revenir {des oignons|aliment} dans une grande poêle.',
  'Ajoutez ensuite {un bouquet de persil|chose}, puis remuez pendant {dix|nombre} minutes sans vous arrêter.',
  'Servez bien chaud, {dans une assiette creuse|lieu}. Le secret du chef : {goûter souvent|verbe} pendant la cuisson.']},
{r:'cuisine',t:'Le gâteau du dimanche',s:'un gâteau inratable',p:[
  'En cuisine aujourd\'hui, le gâteau préféré des enfants. Il vous faut {de la farine|aliment}, {du sucre|aliment} et beaucoup de patience.',
  'Mélangez le tout, puis laissez reposer la pâte {au réfrigérateur|lieu} pendant une nuit entière.',
  'Décorez avec {une cerise|chose}. Attention : ce dessert est très {sucré|adjectif}.']},
{r:'cuisine',t:'L\'astuce du chef',s:'le secret des crêpes',p:[
  'L\'astuce de cuisine : pour réussir vos crêpes à tous les coups, il suffit de {fouetter la pâte|verbe} avant de commencer.',
  'Notre chef, lui, les fait toujours sauter {devant ses invités|lieu}, les yeux fermés.',
  'La dernière a atterri sur {un lampadaire|chose}. Elle a été mangée par {le chien|qui}.']},
{r:'sante',t:'Bien dormir',s:'les secrets du sommeil',p:[
  'Selon une étude très sérieuse, pour bien dormir, il faut {compter les moutons|verbe} juste avant d\'aller au lit.',
  'Les médecins déconseillent en revanche de dormir avec {un téléphone|chose} sous l\'oreiller.',
  'Et si le sommeil ne vient toujours pas, une seule solution : passer la soirée avec {un ami très bavard|qui}.']},
{r:'route',t:'Départs en vacances',s:'les départs en vacances',p:[
  'Journée rouge sur les routes des vacances : on compte déjà {huit cents|nombre} kilomètres de bouchons.',
  'Sur une aire de repos, une famille a oublié {une valise|chose}. Elle s\'en est aperçue trois heures plus tard.',
  'Bison Malin recommande de partir très tôt, ou alors de {prendre le train|verbe}.']},
{r:'monde',t:'Sommet international',s:'un sommet international',p:[
  'Les chefs d\'État du monde entier sont réunis depuis ce matin {dans un grand hôtel|lieu} pour un sommet exceptionnel.',
  'À l\'ordre du jour, une seule question : faut-il interdire {des trottinettes|chose} ?',
  'Après {neuf|nombre} heures de discussion, ils ont surtout décidé de {se revoir bientôt|verbe}.']},
{r:'eco',t:'La folie des soldes',s:'la folie des soldes',p:[
  'Premier jour des soldes : dès l\'aube, des centaines de clients attendaient devant les magasins, guidés par {un vendeur|qui}.',
  'L\'article le plus recherché cette année : {un manteau|chose}, vendu à moitié prix.',
  'Une cliente raconte, encore essoufflée : « {J\'ai couru très vite|phrase} ».']},
{r:'people',t:'Le mariage de l\'année',s:'le mariage de l\'année',p:[
  'C\'est le mariage de l\'année : la chanteuse Lola Paillette a dit oui, hier, {sur une plage|lieu}.',
  'La mariée portait un voile {blanc|adjectif} de quatre mètres de long.',
  'Au menu du banquet : {du homard|aliment}, servi par {un grand chef|qui}.']}
],

/* consignes de la régie : la façon de lire une dépêche. [pictogramme, consigne] */
CONSIGNES:[
  ['🤫','en chuchotant, comme un secret'],['☀️','avec l\'accent chantant du Midi'],['⚽','comme un commentateur de foot'],['🎶','en chantant, façon opéra'],
  ['🐌','très, très lentement'],['⚡','le plus vite possible'],['🤖','comme un robot'],['🐭','avec une toute petite voix de souris'],
  ['☠️','comme un vieux pirate'],['😢','au bord des larmes'],['🚽','comme si tu avais très envie d\'aller aux toilettes'],['👄','en articulant é-nor-mé-ment'],
  ['🐻','avec la voix la plus grave possible'],['🧙','comme une sorcière'],['😍','en étant fou amoureux'],['📺','comme un vendeur de téléachat'],
  ['😴','en bâillant'],['😡','très en colère'],['👶','comme une comptine pour bébé'],['👅','avec un cheveu sur la langue'],
  ['👃','en te pinçant le nez'],['🧓','comme un vieux sage de cent ans'],['🙌','en faisant de grands gestes avec les bras'],['🎤','en rappant'],
  ['🌋','comme si tu annonçais la fin du monde'],['😁','avec un immense sourire (mais sans rire !)'],['☕','avec un accent anglais très chic'],['🥶','en grelottant de froid']],

/* sous le nom du présentateur */
BADGES:['en direct du canapé','vedette du petit écran','n\'a encore jamais ri à l\'antenne','voix officielle du salon','le sérieux incarné','en direct devant la télé','de garde ce soir','diplôme de sérieux, avec mention','le visage de l\'info','en direct, sans filet'],

/* le bandeau qui défile sur le bureau */
BANDEAU:['BOURSE : le cours de la raclette s\'envole','SPORT : le championnat de sieste reporté pour cause de fatigue','TRAFIC : un escargot ralentit la circulation rue du Lavoir','CULTURE : le festival du silence fait salle comble, personne n\'a rien entendu','MÉTÉO DES PLAGES : prévoir une petite laine','SCIENCES : les chaussettes disparaissent bien dans la machine, c\'est prouvé','ÉCONOMIE : la tirelire nationale est pleine de boutons','DERNIÈRE MINUTE : il n\'y a plus de dernière minute','SANTÉ : rire allonge la vie, sauf celle du présentateur','INSOLITE : un canapé élu meilleur ami de l\'homme','CUISINE : la tartine tombe toujours du mauvais côté, l\'enquête piétine','JARDIN : les nains réclament un nouveau bonnet','LOISIRS : le record de saut dans les flaques est battu','ÉCOLE : la récré trop courte, les élèves demandent une prolongation','MODE : le pyjama fait son grand retour au bureau','ANIMAUX : le chat du voisin nie toute implication','TÉLÉVISION : la télécommande retrouvée sous le coussin après trois jours de recherches','VOISINAGE : la perceuse du dimanche matin fait encore parler d\'elle','GASTRONOMIE : la dernière part du gâteau toujours sans propriétaire','TRANSPORTS : la trottinette de mamie flashée à douze kilomètres à l\'heure'],

/* le gage du dernier : [titre, gage] */
GAGES:[
  ['La météo muette','Présente la météo de demain… en mime, sans dire un mot.'],['Le micro-trottoir','Interviewe un invité de ton choix avec une cuillère en guise de micro.'],
  ['Édition spéciale','Annonce le menu du prochain repas comme un événement mondial.'],['Le générique','Fais le générique du journal avec la bouche, du début à la fin.'],
  ['Le direct','Commente en direct, comme un match de foot, quelqu\'un qui se sert à boire.'],['Les excuses officielles','Présente tes excuses à la nation, la main sur le cœur.'],
  ['La page de publicité','Vends-nous l\'objet le plus proche de toi, comme au téléachat.'],['L\'horoscope','Donne l\'horoscope de chaque invité, en une phrase chacun.'],
  ['Le duplex','Va dans la pièce d\'à côté et crie-nous les nouvelles de là-bas.'],['Le bulletin des pistes','Présente le bulletin des pistes… de danse, et montre trois pas.'],
  ['Le tirage du loto','Annonce six numéros avec tout le suspense qu\'il faut.'],['Le reportage animalier','Décris un invité comme un animal sauvage, à voix basse.'],
  ['La minute poésie','Lis les ingrédients d\'un paquet de gâteaux comme un poème d\'amour.'],['Le flash info','Résume la soirée en dix secondes, sans reprendre ton souffle.']]
};
