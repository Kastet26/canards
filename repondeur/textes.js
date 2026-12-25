/* Le répondeur catastrophe : tous les textes du jeu. C'est le fichier à retoucher pour ajouter une situation, un mot, un ton ou un gage.
   L'écran et les téléphones le chargent tous les deux.

   Règles d'écriture
   - Une situation : q, chez qui on appelle (sans « ton » ni « votre » : la même fiche sert sur l'écran et sur les téléphones) ;
     f, la bêtise à se faire pardonner, à l'infinitif, seize mots au plus ; c, le rappel en trois ou quatre mots, affiché pendant
     l'écoute ; a, l'annonce du répondeur, dix-huit mots au plus. Tout est inventé : aucune personne réelle, aucune marque.
   - Un mot imposé doit se reconnaître à l'oreille, du premier coup, et ne figurer dans aucune situation (outils/verif.mjs le contrôle).
     Les mots « tordus » ne sortent qu'à partir du troisième niveau, un seul par message.
   - Un ton tient en quelques mots et se joue sans accessoire. Un gage se fait en moins d'une minute, sans rien d'humiliant. */
const SITUATIONS=[
{q:"Mamie Huguette",f:"Avoir oublié son anniversaire. Pour la troisième année de suite.",c:"anniversaire oublié",a:"Vous êtes bien chez Huguette. Je suis au loto ou à la gym. Parlez fort après le bip !"},
{q:"M. Grandjean, le patron",f:"Avoir crié « C'est nul ! » en pleine réunion. Le micro était allumé.",c:"micro resté allumé",a:"Grandjean, absent. Soyez bref, soyez clair, soyez rentable. Bip."},
{q:"Le voisin du dessous",f:"Avoir fait la fête jusqu'à cinq heures du matin. Un mardi.",c:"fête du mardi",a:"Si c'est encore pour du bruit, j'ai déjà appelé la police. Sinon, parlez."},
{q:"Chouchou, le grand amour",f:"Avoir oublié le dîner des dix ans de rencontre. Pour aller au bowling.",c:"dîner oublié",a:"C'est le répondeur de Chouchou. Si c'est toi, j'espère que tu as une très bonne excuse."},
{q:"Mme Pichon, la maîtresse",f:"Ne pas avoir signé le cahier de liaison depuis la rentrée.",c:"cahier pas signé",a:"Classe de Mme Pichon. Les excuses sont notées sur vingt. Appliquez-vous."},
{q:"Le garagiste",f:"Avoir rendu la voiture de prêt avec une portière en moins.",c:"portière en moins",a:"Garage Dubois. Si ça fume, coupez le moteur. Si ça ne fume plus, laissez un message."},
{q:"Lulu, l'ami de toujours",f:"Avoir raconté son grand secret à tout le monde. Y compris à sa mère.",c:"secret répété",a:"Salut, c'est Lulu ! Si tu sais garder un secret, parle après le bip."},
{q:"La boulangère",f:"Avoir commandé quarante croissants, et n'être jamais venu les chercher.",c:"quarante croissants",a:"Boulangerie Croûte que Croûte. On est dans le pétrin. Laissez un message !"},
{q:"Le docteur Molaire, dentiste",f:"Avoir raté le rendez-vous pour la cinquième fois de suite.",c:"rendez-vous raté",a:"Cabinet du docteur Molaire. Ouvrez grand, et parlez après le bip."},
{q:"La grande sœur",f:"Avoir emprunté sa voiture « pour cinq minutes ». C'était il y a trois semaines.",c:"voiture empruntée",a:"C'est ma messagerie. Si tu m'as emprunté quelque chose, rends-le. Puis parle."},
{q:"Le Père Noël",f:"Avoir été sage toute l'année. Sauf en mars, en juillet, et hier soir.",c:"année pas très sage",a:"Ho, ho, ho ! Je suis sur mon traîneau. Laissez vos excuses après le grelot."},
{q:"Le président du club de pétanque",f:"Avoir perdu le cochonnet officiel, la veille du grand tournoi.",c:"cochonnet perdu",a:"Club de pétanque La Boule Joyeuse. Tu tires ou tu pointes ? En attendant, parle."},
{q:"Nadine, la belle-mère",f:"Avoir dit que sa blanquette était « pas mal, pour une fois ».",c:"blanquette vexée",a:"C'est Nadine. Je cuisine. Si c'est pour critiquer, raccrochez tout de suite."},
{q:"Monsieur le maire",f:"Avoir garé sa voiture sur le podium de la fête du village.",c:"voiture sur le podium",a:"Mairie, bonjour. Le maire coupe un ruban. Parlez après le bip républicain."},
{q:"Le coiffeur",f:"Être parti sans payer, la serviette sur la tête et la coupe à moitié faite.",c:"parti sans payer",a:"Salon Mèche Rebelle. On vous rappelle en deux coups de ciseaux."},
{q:"Les invités de ce soir",f:"Avoir oublié de faire les courses. Et la cuisine. Et le ménage.",c:"rien n'est prêt",a:"On est en route, on arrive dans cinq minutes ! On espère que tout est prêt."},
{q:"Le prof de sport",f:"Avoir le même mot d'excuse pour la natation depuis 1998.",c:"mot d'excuse éternel",a:"Gymnase municipal. Faites dix pompes, puis parlez après le coup de sifflet."},
{q:"La vétérinaire",f:"Lui avoir fait soigner un chien qui n'était pas le bon. Ni même un chien.",c:"mauvais animal",a:"Clinique des Quatre Pattes. Aboyez, miaulez ou parlez après le bip."},
{q:"Le facteur",f:"Le chien l'a encore poursuivi. Cette fois, jusqu'à la poste.",c:"facteur poursuivi",a:"C'est le facteur. Je ne sonne plus chez vous. Dites-moi pourquoi je reviendrais."},
{q:"Le banquier",f:"Avoir acheté un jacuzzi avec l'argent du loyer.",c:"jacuzzi imprévu",a:"Banque du Bas de Laine. Votre appel a un coût. Votre excuse aussi."},
{q:"Le chef étoilé",f:"Avoir demandé du ketchup pour accompagner son homard.",c:"ketchup sur le homard",a:"Restaurant Le Grand Fouet. Le chef est en cuisine. Il a très bien entendu."},
{q:"Le colocataire",f:"Avoir mangé son gâteau d'anniversaire. La veille. En entier.",c:"gâteau englouti",a:"C'est ma messagerie. Non, je n'ai pas touché à ton yaourt. Bip."},
{q:"La mariée",f:"Être arrivé à son mariage avec deux heures de retard. En jogging.",c:"mariage en jogging",a:"Vive les mariés ! On danse, on ne décroche pas. Laissez vos vœux de bonheur."},
{q:"Le moniteur d'auto-école",f:"Avoir garé la voiture d'examen dans la fontaine de la place.",c:"voiture dans la fontaine",a:"Auto-école du Bon Virage. Mettez votre clignotant, puis parlez."},
{q:"La propriétaire",f:"Avoir repeint tout le salon en rose fluo. Sans rien demander.",c:"salon rose fluo",a:"Ici la propriétaire. Si c'est pour le loyer, parlez. Si c'est pour des travaux, non."},
{q:"Le chef d'orchestre",f:"Avoir éternué en plein silence, juste avant le solo de triangle.",c:"éternuement au concert",a:"Maestro absent. Laissez un message, en mesure et sans fausse note."},
{q:"Tatie Josiane",f:"Avoir offert à quelqu'un d'autre le pull qu'elle avait tricoté. Elle l'a reconnu.",c:"pull refilé",a:"C'est Tatie Josiane ! Je tricote. Une maille à l'endroit, un message à l'envers."},
{q:"La dame de la bibliothèque",f:"Rendre un livre avec vingt-deux ans de retard. Et une tache de confiture.",c:"livre en retard",a:"Bibliothèque municipale. Chut ! Parlez tout bas après le bip."},
{q:"L'arbitre",f:"L'avoir traité de pingouin, dimanche, devant tout le stade.",c:"arbitre vexé",a:"Ici l'arbitre. Attention : toute excuse bidon, c'est carton rouge."},
{q:"Monsieur Moustache, le chat",f:"Avoir oublié ses croquettes. Il fixe la gamelle vide depuis ce matin.",c:"croquettes oubliées",a:"Miaou. Je dors. Déposez les croquettes après le bip."},
{q:"Le contrôleur des impôts",f:"Avoir déclaré son poisson rouge comme enfant à charge.",c:"poisson rouge déclaré",a:"Centre des impôts. Nous savons déjà tout. Parlez quand même."},
{q:"Le commandant de bord",f:"Avoir fait attendre deux cents passagers pour finir son sandwich.",c:"avion retardé",a:"Ici votre commandant. Attachez votre ceinture et parlez après le bip."},
{q:"Papy Raymond",f:"Avoir cassé sa canne à pêche fétiche en jouant au chevalier.",c:"canne à pêche cassée",a:"C'est Raymond. Je suis à la pêche. Pas de bruit, ça mord. Bip."},
{q:"Le plombier",f:"L'avoir fait venir en urgence un dimanche. Le robinet était juste fermé.",c:"plombier pour rien",a:"Plomberie Tuyau et Fils. Si ça fuit, mettez une bassine et parlez."},
{q:"La baby-sitter",f:"Être rentré avec quatre heures de retard. Elle dormait dans le panier du chien.",c:"quatre heures de retard",a:"C'est ma messagerie. Les enfants dorment. Enfin, je crois. Bip."},
{q:"Le chef scout",f:"Avoir mangé toutes les guimauves avant le feu de camp.",c:"guimauves englouties",a:"Scout toujours… mais pas disponible ! Laissez un message, et soyez prêt."},
{q:"L'entraîneur de foot",f:"Avoir marqué trois buts dans la même mi-temps. Contre son camp.",c:"buts contre son camp",a:"Ici le coach. On ne lâche rien ! Sauf un message, après le bip."},
{q:"La directrice du zoo",f:"Avoir laissé ouverte la porte de l'enclos des manchots.",c:"manchots en liberté",a:"Zoo du Bois Joli. Merci de ne pas nourrir le répondeur. Parlez."},
{q:"La photographe du mariage",f:"Avoir fermé les yeux sur toutes les photos. Toutes.",c:"yeux fermés",a:"Studio Clic-Clac. Souriez… et parlez après le flash."},
{q:"Le cousin Kévin",f:"Avoir gagné au loto avec ses numéros à lui. Sans rien lui dire.",c:"loto du cousin",a:"C'est Kévin. Si tu me dois de l'argent, tape un. Sinon, parle."},
{q:"La voisine d'en face",f:"Avoir arrosé ses plantes pendant les vacances. Avec du désherbant.",c:"plantes désherbées",a:"Je suis dans mon jardin. Mes bégonias vous écoutent. Parlez-leur gentiment."},
{q:"Le capitaine du bateau",f:"Avoir jeté l'ancre. Sans l'avoir attachée.",c:"ancre perdue",a:"Ici le capitaine. Je suis en mer. Laissez un message à la marée montante."},
{q:"Le gardien du musée",f:"S'être adossé à une statue vieille de deux mille ans. Elle n'a plus de bras.",c:"statue sans bras",a:"Musée des Beaux-Arts. On regarde avec les yeux. On parle après le bip."},
{q:"Le prof de maths du collège",f:"Avoir encore son compas. Emprunté en sixième.",c:"compas jamais rendu",a:"Vous avez trente secondes. Toute excuse fausse retire deux points."},
{q:"Le DJ de la soirée",f:"Avoir débranché toute la sono pour recharger son téléphone.",c:"sono débranchée",a:"Yo, c'est le DJ ! Fais du bruit après le bip !"},
{q:"Le boucher",f:"Lui avoir annoncé qu'on devenait végétarien. Devant toute la file d'attente.",c:"boucher trahi",a:"Boucherie du Centre. Et avec ceci ? Un message, après le bip."},
{q:"La petite souris",f:"Lui avoir glissé une dent en plastique sous l'oreiller.",c:"fausse dent",a:"Ici la petite souris. Je compte mes dents. Laissez la vôtre après le bip."},
{q:"Le livreur de pizzas",f:"L'avoir fait monter sept étages à pied. Ce n'était pas la bonne adresse.",c:"sept étages pour rien",a:"Pizzas du Scooter Fou ! Trente minutes pour livrer, trente secondes pour vous excuser."},
{q:"Marraine",f:"Avoir revendu son cadeau de Noël sur Internet. C'est elle qui l'a racheté.",c:"cadeau revendu",a:"C'est Marraine ! Je suis sûrement en train de te chercher un cadeau. Bip !"},
{q:"Le gardien du camping",f:"Avoir planté sa tente au beau milieu du terrain de boules.",c:"tente mal plantée",a:"Camping des Pins Parasols. Après vingt-deux heures, on chuchote. Même au téléphone."},
{q:"Le maître-nageur",f:"Avoir fait une bombe dans le petit bain, pendant le cours des bébés nageurs.",c:"bombe au petit bain",a:"Piscine municipale. Bonnet obligatoire pour laisser un message."},
{q:"Tonton Gégé",f:"Avoir avalé la fève pour ne pas payer la prochaine galette.",c:"fève avalée",a:"C'est Gégé ! Je suis à table. Rappelle au dessert, ou parle maintenant."},
{q:"Le serveur du restaurant",f:"Être parti sans payer, en laissant son beau-frère en caution.",c:"beau-frère en caution",a:"Restaurant Chez Marcel. Le plat du jour, c'est votre excuse. On vous écoute."},
{q:"La cheffe de chœur",f:"Avoir chanté si faux, et si fort, que trois choristes ont démissionné.",c:"fausses notes",a:"Chorale Les Voix du Lavoir. Donnez le la… puis votre message."},
{q:"Le médecin de famille",f:"Avoir corrigé son diagnostic pendant une heure, téléphone à la main.",c:"docteur Internet",a:"Cabinet médical. Dites « trente-trois », puis laissez votre message."},
{q:"La conductrice du bus",f:"Avoir tiré le signal d'alarme pour descendre devant chez soi.",c:"arrêt sur mesure",a:"Ligne 12, terminus. On ne parle pas au conducteur. Sauf après le bip."},
{q:"L'équipe du karaoké",f:"Avoir gardé le micro pendant onze chansons d'affilée.",c:"micro confisqué",a:"On chante, on ne répond pas ! Laisse ton message… en rythme."},
{q:"La directrice de l'hôtel",f:"Être reparti avec les serviettes, le peignoir et la télévision.",c:"souvenirs de l'hôtel",a:"Hôtel Bellevue. Le petit-déjeuner est servi jusqu'à dix heures. Les excuses, toute la journée."},
{q:"Le voisin jardinier",f:"Avoir laissé le robot-tondeuse raser ses tulipes de concours.",c:"tulipes rasées",a:"Je suis au potager. Parlez à mes tomates, elles me répéteront."},
{q:"Les parents",f:"Avoir organisé une « petite » fête pendant leurs vacances. Il reste un âne dans le salon.",c:"fête à la maison",a:"On est en vacances, tout va bien ! On espère que la maison aussi…"},
{q:"Le marié",f:"Avoir perdu les alliances. En étant le témoin.",c:"alliances perdues",a:"Je me marie dans une heure ! Si tu es mon témoin, dis-moi que tu as les alliances."},
{q:"La prof de piano",f:"Ne pas avoir travaillé son morceau. Depuis quatre ans.",c:"morceau pas travaillé",a:"Do, ré, mi, je ne suis pas ici. Fa, sol, la, parlez après le si. Bip."},
{q:"Le directeur du cirque",f:"Avoir fait éternuer l'éléphant pendant le numéro des assiettes.",c:"assiettes cassées",a:"Mesdames et messieurs… le directeur est absent ! Faites votre numéro après le bip."},
{q:"Le lutin en chef",f:"Avoir ouvert tous les cadeaux le 23 décembre, « pour vérifier ».",c:"cadeaux ouverts",a:"Atelier du Père Noël, service des réclamations. Soyez sage et parlez."},
{q:"Le voisin bricoleur",f:"Lui avoir rendu sa perceuse. En trois morceaux.",c:"perceuse en morceaux",a:"Je perce un trou. BZZZ ! Quoi ? Parlez plus fort après le bip !"},
{q:"La prof de yoga",f:"S'être endormi pendant la relaxation. Et avoir ronflé jusqu'au cours suivant.",c:"ronflements au yoga",a:"Namasté. Inspirez… expirez… et parlez après le gong."},
{q:"Le pâtissier",f:"S'être assis sur la pièce montée, dix minutes avant le mariage.",c:"pièce montée écrasée",a:"Pâtisserie Chou et Crème. On vous rappelle dès que la crème a pris."},
{q:"La maîtresse de maison",f:"Avoir renversé la sauce sur la nappe blanche. Puis sur le chien. Puis sur elle.",c:"sauce renversée",a:"Je reçois du monde ce soir. Essuyez vos pieds, et laissez un message propre."}
];

/* Les mots imposés : trois par message, pris dans trois familles différentes. */
const MOTS={
animal:["chameau","hérisson","flamant rose","limace","dindon","autruche","crevette","kangourou","moustique","dromadaire","écureuil","perroquet","sanglier","marmotte","bigorneau","cigogne","blaireau","méduse","chèvre","poulpe","lama","castor","hippopotame","sardine","coccinelle","paon","otarie","mammouth","grenouille","tortue","taupe","pélican","crocodile","escargot","hamster","poney","mouette","ver de terre","raton laveur","pigeon","licorne","dinosaure","koala","girafe"],
metier:["notaire","pompier","fleuriste","astronaute","magicien","ramoneur","pirate","bûcheron","douanier","majordome","cascadeur","ventriloque","fromager","vampire","clown","sorcière","détective","cow-boy","trapéziste","viking","pharaon","druide","funambule","apiculteur","garde champêtre","bergère","gendarme","chirurgien","catcheur","espion","ninja","empereur","nounou","dompteur","mime","sumo","huissier","marin","jongleur","inspecteur","fantôme"],
miam:["raclette","choucroute","saucisson","cornichon","brioche","camembert","spaghetti","tartiflette","merguez","chouquette","mayonnaise","ratatouille","crêpe","cassoulet","pistache","moutarde","endive","betterave","nougat","quiche","fondue","courgette","radis","bretzel","compote","anchois","artichaut","macaron","potiron","vinaigrette","rillettes","cacahuète","pamplemousse","chantilly","ananas","andouillette","poireau","saucisse","gaufre","boudin","navet","lasagnes","pruneau","brocoli","couscous"],
objet:["trottinette","parapluie","aspirateur","trombone","tuba","pantoufle","grille-pain","baignoire","accordéon","échelle","moufle","tronçonneuse","parachute","ventilateur","cactus","tabouret","sèche-cheveux","arrosoir","boussole","perruque","trampoline","canapé","brouette","luge","harmonica","bouée","épuisette","casserole","sombrero","lampadaire","toboggan","catapulte","pédalo","tire-bouchon","cornemuse","ukulélé","montgolfière","paillasson","boule à facettes","déambulateur","fer à repasser","chaussette","râteau","tambourin","salopette","bigoudi","nain de jardin"],
lieu:["grenier","igloo","phare","volcan","cathédrale","laverie","banquise","rond-point","manège","ascenseur","péage","caravane","donjon","poulailler","sous-marin","patinoire","cabane","désert","télésiège","kermesse","Tombouctou","pôle Nord","salle des fêtes","tunnel","île déserte","fête foraine","déchetterie","parking","pyramide","station-service","labyrinthe","Honolulu","téléphérique","marécage","grotte","château fort","terrain vague","discothèque","sauna","abribus","chapiteau"]
};
const TORDUS={
animal:["ornithorynque","phacochère","bernard-l'ermite","salamandre","tamanoir","chihuahua","hippocampe","ouistiti","cacatoès","mille-pattes"],
metier:["podologue","taxidermiste","ostéopathe","scaphandrier","prestidigitateur","ornithologue","saxophoniste","sous-préfet","spéléologue","contorsionniste"],
miam:["topinambour","rutabaga","profiterole","paupiette","salsifis","cancoillotte","pâtisson","quenelle","bouillabaisse","gratin dauphinois"],
objet:["essoreuse à salade","yaourtière","rouleau à pâtisserie","kaléidoscope","métronome","scoubidou","épluche-légumes","castagnettes","périscope","édredon"],
lieu:["Ouagadougou","Kuala Lumpur","Kilimandjaro","Vladivostok","arrière-cuisine","amphithéâtre","Azerbaïdjan","Pétaouchnok","Perpète-les-Oies","Chamonix"]
};

/* Les tons imposés (à partir du deuxième niveau). Ils complètent « Message à laisser… » */
const TONS=["en chuchotant","comme un commentateur de foot","en pleurant à chaudes larmes","très, très lentement","le plus vite possible","comme un robot","avec un gros rhume","en chantant","comme au téléachat","comme une sorcière","en étant mort de rire","comme un pirate","complètement terrorisé","comme une déclaration d'amour","comme un général en colère","comme un GPS","en bâillant","comme un bébé","comme à l'opéra","essoufflé, en plein jogging","comme un agent secret","très zen, en plein yoga","comme un vieux sage","furieux, mais très poli","comme un commissaire-priseur","avec le hoquet","comme dans un film d'horreur","comme une hôtesse de l'air","en parlant du nez","comme le bulletin météo","en rappant","comme un conte pour enfants"];

/* Les caprices du répondeur à l'écoute : seulement si le réglage « Le répondeur déforme les voix » est sur Oui (Non par défaut :
   on doit d'abord comprendre les messages), et à partir du troisième niveau. k : la clé lue par son.js */
const PANNES=[
{k:"vite",n:"La bande s'emballe",d:"voix de souris"},
{k:"lent",n:"Les piles sont à plat",d:"voix d'ogre"},
{k:"gondole",n:"La bande gondole",d:"voix qui chevrote"},
{k:"yoyo",n:"Le moteur fait le yoyo",d:"vite, lentement, vite…"},
{k:"puits",n:"Le répondeur est tombé dans un puits",d:"écho, écho, écho…"}
];

const NIVEAUX=[
{n:"Trois mots",r:"Votre téléphone vous donne trois mots. Glissez-les dans votre message d'excuse !"},
{n:"Trois mots et un ton",r:"Trois mots à placer… et un ton imposé pour tout le message."},
{n:"Le mot tordu",r:"Un des trois mots est tordu. Bon courage pour le glisser l'air de rien !"},
{n:"Le grand n'importe quoi",r:"Un mot tordu à placer, et un ton imposé pour tout le message."}
];
/* La phrase ajoutée aux niveaux 3 et 4 quand le réglage « Le répondeur déforme les voix » est sur Oui */
const NIVEAU_PANNE="Et le vieux répondeur déforme les voix !";

/* Le tampon du message préféré, et ceux des autres */
const ACCEPTE="EXCUSE ACCEPTÉE";
const REFUS=["RAPPELEZ DEMAIN","PEUT MIEUX FAIRE","ON EN REPARLERA","MOUAIS…","À REVOIR","PAS CONVAINCU","DOSSIER EN ATTENTE","C'EST NOTÉ","ON VERRA","BIEN TENTÉ","HUM…","PRESQUE"];

/* Le gage du dernier du classement (à partir de trois joueurs) */
const GAGES=[
"Présente tes excuses à la plante verte la plus proche. À genoux.",
"Jusqu'à la prochaine partie, réponds « Allô ? » chaque fois qu'on dit ton prénom.",
"Refais ton dernier message en direct, devant tout le monde. En chantant.",
"Pendant cinq minutes, imite une sonnerie de téléphone chaque fois que quelqu'un se lève.",
"Laisse un message d'excuse, à voix haute, au canapé. Il a beaucoup souffert ce soir.",
"Sers à boire à tout le monde, en disant « Ne quittez pas » à chaque verre.",
"Jusqu'à la prochaine partie, termine toutes tes phrases par « Bip ! ».",
"Décroche un téléphone imaginaire et commande une pizza pour toute la salle. Avec les détails.",
"Présente tes excuses à chaque personne de la pièce, avec une raison différente à chaque fois.",
"Fais la musique d'attente : chantonne pendant trente secondes, sans t'arrêter.",
"Dis du bien de ton voisin de gauche pendant vingt secondes. Sans reprendre ton souffle, ou presque.",
"Récite l'alphabet comme si c'était un message très, très urgent.",
"Pendant dix minutes, annonce comme un standardiste chaque personne qui entre dans la pièce.",
"Mime ta dernière excuse, sans un mot. Les autres doivent retrouver tes trois mots.",
"Parle comme une messagerie pendant deux minutes : « Vous avez demandé… le sel. Tapez un. »",
"Fais semblant de téléphoner avec ta chaussure, et raconte ta journée à ta grand-mère."
];

/* Mise en forme française : apostrophes courbes, espaces fines insécables avant ! ? ; : » et après « */
function typo(t){return String(t).replace(/'/g,'’').replace(/ ([!?;:»])/g,'\u202f$1').replace(/« /g,'«\u202f')}
/* un mot tel qu'on l'affiche en grand */
const MAJ=t=>typo(t).toLocaleUpperCase('fr-FR');
