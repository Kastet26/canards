# GeoBoum perso : tous les jeux au sol

Jeux de groupe pour vidéoprojecteur au sol, réunis dans une seule application : **GeoBoum perso**.

L'application s'appelait **Geogame** jusqu'au 2 janvier 2027. Seul le nom affiché a changé : le code garde l'ancien nom (objet `GEOGAME`, clés `geogame_…` gardées dans les navigateurs, `icones/geogame-*.png`, `lumieres/geogame-lumieres.zip`, dossier `GeogameLumieres` du PC), pour que les appareils déjà réglés continuent de marcher. Ne pas renommer ces identifiants.

- Accueil de l'application : https://kastet26.github.io/canards/menu.html

## Droits

**© 2026 Geoffrey Garnier. Tous droits réservés.** Ce dépôt est public parce qu'il fait fonctionner le site, mais ce n'est pas un projet libre : rien ne peut être copié, modifié, republié ou exploité sans accord écrit. Les conditions sont dans [LICENSE.md](LICENSE.md).

Ce qui vient d'autres auteurs (bibliothèques, polices, pictogrammes, données des cartes, voix) garde sa propre licence : la liste est dans [CREDITS.md](CREDITS.md), les textes des licences dans `licences/`. La page `mentions.html` du site affiche les deux, et le bas de l'accueil y renvoie.

Pour tout nouveau jeu : ce qui est repris ailleurs doit avoir une licence qui permet de le publier, une ligne dans `CREDITS.md` et sa notice à côté de lui dans le dépôt.

## GeoBoum perso, l'application

`menu.html` est l'accueil : tous les jeux, triés par ce qu'ils demandent (téléphones par QR code, Spotify, rien du tout, décors), avec une recherche. Le bouton « Installer l'application » l'installe sur le PC du projecteur avec Chrome ou Edge (icône sur le bureau, fenêtre à part). Elle reste à jour toute seule.

- `manifest.webmanifest`, `icones/`, `sw.js` : ce qui rend le site installable et lui donne une copie de secours des pages déjà ouvertes.
- `lib/app.js` : chargé par `lib/image-sol.js` sur chaque page de jeu, il ajoute le bouton « ← GeoBoum perso » de retour à l'accueil.
- PC, téléphone et tablette : l'aide du bouton « Installer l'application » donne la marche à suivre pour Chrome ou Edge sur PC, Chrome sur Android et Safari sur iPhone ou iPad, et s'ouvre sur l'appareil reconnu. Pendant un jeu, `lib/app.js` empêche l'écran de se mettre en veille et, sur un téléphone tenu debout, demande de le tourner à l'horizontale.
- Une carte ajoutée à `menu.html` est classée toute seule : « Téléphones » si elle est sous un titre qui parle de téléphones, « Spotify » si ses étiquettes (`.infos`) contiennent le mot Spotify (« Spotify possible » = facultatif), « Décors » sous le titre Décors, sinon « Sans rien ».
- Les jeux du moteur « Jeux au sol » s'ouvrent par `musique/?jeu=<clé>` (leurs images sont dans `musique/carte`, `photo`, `jeu`, `toit`). Leurs cartes sont entre `<!-- sol:debut -->` et `<!-- sol:fin -->`.

## Le même rythme dans tous les jeux

On ne fait pas attendre les joueurs, et tous les jeux se commandent de la même façon :

- premier geste au plus tard quelques secondes après le lancement, 4 à 7 secondes pour une annonce qui ne demande rien (titre, règle, niveau), nouvelle partie 12 secondes après la fin ;
- un texte à lire en entier pour jouer (gage, question, indice, prophétie) garde tout son temps de lecture ;
- « Niveau de départ » : première ligne des réglages de chaque jeu à niveaux ;
- pendant le jeu : → la suite (passe l'attente, le niveau, ou relance depuis l'écran de fin ; dans un jeu à téléphones, lance la partie sans attendre le décompte), ← niveau précédent, Échap retour à la fiche. Les mêmes boutons s'affichent en haut à gauche quand la souris bouge.

Pour un nouveau jeu, tout est dans `lib/image-sol.js` : `GEOGAME.commandes({actif, suite, retour, nom})`, `GEOGAME.salon({ph, n, passe, lance, saute})` pour un jeu à téléphones, `GEOGAME.annonce(texte, k)` (durée d'une annonce) et `GEOGAME.depart(noms, avant, raz)` (la ligne « Niveau de départ »). `lib/app.js` branche les touches et les boutons. Dans le moteur « Jeux au sol » (`musique/`), c'est l'objet `Rythme`.

## Jeux avec les téléphones des invités

Les invités jouent avec leur téléphone, sans compte ni application : ils scannent le QR code affiché au sol.

- Course de canards à secouer : https://kastet26.github.io/canards/
- Le ballon qui gonfle : https://kastet26.github.io/canards/ballons/
- Ne réveillez pas le dragon : https://kastet26.github.io/canards/dragon/
- Course de petites voitures : https://kastet26.github.io/canards/voitures/
- Le DJ fou : https://kastet26.github.io/canards/dj/
- Le juke-box des invités (Spotify) : https://kastet26.github.io/canards/jukebox/
- Les missions secrètes (toute la soirée) : https://kastet26.github.io/canards/missions/
- Karaoké avec YouTube : https://kastet26.github.io/canards/karaoke/
- Le serveur maladroit : https://kastet26.github.io/canards/serveur/
- 1, 2, 3 soleil : https://kastet26.github.io/canards/soleil/
- Le tombeau du pharaon : https://kastet26.github.io/canards/tombeau/
- La bombe à désamorcer : https://kastet26.github.io/canards/bombe/
- L'imposteur : https://kastet26.github.io/canards/imposteur/
- Meurtre au manoir : https://kastet26.github.io/canards/manoir/
- Vaisseau en détresse : https://kastet26.github.io/canards/vaisseau/
- Le grand braquage : https://kastet26.github.io/canards/braquage/
- Le fantôme de la maison : https://kastet26.github.io/canards/fantome/
- Les urgences : https://kastet26.github.io/canards/urgences/
- La bataille de châteaux : https://kastet26.github.io/canards/chateaux/
- Le tueur de la ville : https://kastet26.github.io/canards/tueur/
- La disparue du lac : https://kastet26.github.io/canards/lac/
- La scène de crime : https://kastet26.github.io/canards/crime/
- Le petit bac : https://kastet26.github.io/canards/bac/
- Le grand plateau télé : https://kastet26.github.io/canards/plateau/
- Le sondage en or massif : https://kastet26.github.io/canards/sondage/
- L'image cachée : https://kastet26.github.io/canards/cachee/
- Le défi Geopix : https://kastet26.github.io/canards/punaise/
- Le détecteur de mensonges : https://kastet26.github.io/canards/mensonge/
- Ni oui ni non : https://kastet26.github.io/canards/ouinon/
- Le karaoké des bruitages : https://kastet26.github.io/canards/bruitages/
- Le journal télévisé fou : https://kastet26.github.io/canards/journal/
- Le répondeur catastrophe : https://kastet26.github.io/canards/repondeur/
- Le traducteur en direct : https://kastet26.github.io/canards/traducteur/
- Le bazar de minuit : https://kastet26.github.io/canards/bazar/
- Statues néon 3D avec Spotify (sans téléphone) : https://kastet26.github.io/canards/statues/
- Blind test au sol avec Spotify : https://kastet26.github.io/canards/blindtest/
- Les chaises musicales (Spotify facultatif) : https://kastet26.github.io/canards/chaises/
- Sol en lave avec Spotify : https://kastet26.github.io/canards/musique/?jeu=lave
- Le sol qui lit dans les pensées (sans téléphone) : https://kastet26.github.io/canards/pensees/
- Tu préfères ? (sans téléphone) : https://kastet26.github.io/canards/preferes/
- La voyante (sans téléphone) : https://kastet26.github.io/canards/voyante/
- Ombres chinoises (sans téléphone) : https://kastet26.github.io/canards/ombres/
- La France géante (avec des ballotins) : https://kastet26.github.io/canards/france/
- L'Europe géante (avec des ballotins) : https://kastet26.github.io/canards/europe/
- Décor « Aquarium sous plancher de verre » (retiré de l'accueil GeoBoum perso le 22/12, la page existe toujours) : https://kastet26.github.io/canards/aquarium/

## Un seul QR code pour la soirée

Les invités scannent une fois, puis leur téléphone suit l'écran : quand le PC ouvre un jeu à téléphones, chaque téléphone ouvre la manette de ce jeu, prénom et couleur déjà remplis, et il ne reste qu'à toucher le bouton d'entrée. Entre deux jeux, ou pendant un jeu sans téléphone, il attend au salon.

- Le QR code est à l'accueil GeoBoum perso et, en grand, sur https://kastet26.github.io/canards/salon/ (un étang la nuit où chaque invité dépose une lanterne à son prénom). Celui de chaque jeu porte le même code de soirée : il marche aussi bien, pour les retardataires.
- `lib/salon.js` fait tout. Sur les écrans, il est chargé par `lib/app.js` ; sur les téléphones, par `relais.js`. L'écran annonce toutes les 2 secondes le jeu ouvert et son code de salle ; les téléphones écoutent. Si deux fenêtres GeoBoum perso sont ouvertes sur le PC, un jeu l'emporte sur l'accueil.
- Le code de la soirée est gardé dans le navigateur du PC (`geogame_soiree`) et ne change que si l'on touche « Nouveau code » dans le salon. Chaque jeu garde en plus son propre code de salle ; le bouton « Nouveau code » d'un jeu ne perd personne.
- Un nouveau jeu à téléphones est suivi sans rien ajouter, à condition de garder le schéma des autres : `index.html` et `m.html` dans son dossier, toutes les liaisons par `brancheRelais()`, premier sujet écouté par l'écran `SUJET+code+'/j/+'`, lien du QR code avec `paramsManette()`, joueur en `cn_id`, `cn_nom`, `cn_coul`.
- Fichiers du salon (`salon/`) : `index.html` et `ecran.js` (l'écran), `m.html` et `manette.js` (le téléphone), `lanterne.js` (le dessin commun).

## Les applis « toute la soirée »

Le juke-box, le mur de photos, les missions secrètes, le bar, les Oscars et la bestiole restent affichés toute la soirée, sur un PC, la télé ou une tablette (« Les écrans de la soirée », plus bas, les répartit et les pilote). Chacun y participe quand il veut depuis son téléphone. `lib/applis.js` porte ce qu'elles partagent ; il se charge par une ligne avant `relais.js`, sur la page de l'écran comme sur celle du téléphone. À l'accueil, elles ont leur rubrique, avec un repère par appli (`<!-- appli:photos -->`).

- **Des onglets sur le téléphone.** Une barre, en bas, montre les applis ouvertes ce soir et passe de l'une à l'autre d'un appui, prénom et couleur gardés. Elle paraît aussi dans la page d'attente du salon, jamais dans un jeu. Sa hauteur est dans la variable CSS `--applis-bas`.
- **Le téléphone reste dans son appli.** Chaque écran d'appli s'annonce sur `jeuxausol-soiree-v1/<soirée>/a/<dossier>`. Un téléphone qui est dans une appli y reste quand un écran en montre une autre ; seul un vrai jeu l'emmène, et il revient ensuite à l'appli où il était.
- **Une clé secrète par soirée.** Les relais MQTT sont publics : quiconque s'y branche lit ce qui passe. Une clé de 12 caractères, gardée avec le code de la soirée, ne voyage que dans les QR codes, à la fin du lien (`#CODE-relais-CLÉ`, une partie de l'adresse qui n'est envoyée à aucun serveur). `APPLIS.coffre('nom')` chiffre et déchiffre avec elle (AES-GCM). Le QR code de la soirée la porte aussi, tant qu'une appli a servi dans les 14 dernières heures ; ceux des jeux ne la portent pas.
- **Plusieurs écrans, une soirée.** Un lien vers un autre écran porte `#…&p=<soirée>&k=<clé>` (`APPLIS.lien()`) : l'appareil qui l'ouvre rejoint la même soirée.
- **Dans un cadre.** Une appli montrée dans un `<iframe>` (la page `ensemble/`, qui les répartit sur les écrans de la maison) n'a pas le bouton « ← GeoBoum perso » et laisse la page autour annoncer l'écran. Avec `?qr=0`, elle ne montre pas son QR code (`APPLIS.sansQR`).
- **L'accueil du téléphone.** Un invité qui scanne le QR code de la soirée reste sur la page de la soirée (`salon/m.html`) : une tuile par appli ouverte, et le bouton « J'ai soif ! ». Seul un jeu l'emmène.
- **L'hôte.** Une seconde clé (`APPLIS.regie`) ne quitte pas ses écrans et sa télécommande ; `APPLIS.hote` est vrai sur son téléphone, `APPLIS.preuve('texte')` signe un ordre que les écrans vérifient (retirer une photo).

Le mode d'emploi pour une nouvelle appli est en tête de `lib/applis.js`. Banc : `outils/tapplis.mjs` du dossier `photos/`.

## Les boissons

Tout ce qu'il y a à boire ce soir sur une ardoise (`boissons/`), les cocktails qu'on peut faire avec, et qui veut quoi. C'est une simple liste, pas un bar à gérer : ni stock, ni carte, ni quantités.

- **La liste.** « Ajouter une boisson » : on tape ce qu'on veut (plusieurs à la fois, séparées par des virgules) ou on touche parmi 60 idées. La rubrique se devine d'après le nom. Les sirops sont avec les sans alcool. Le frais des recettes (citrons, menthe…) se coche dans « En cuisine » du panneau d'ajout : il ne paraît pas sur la liste, on ne le commande pas. Toucher une boisson : la commander pour quelqu'un, dire qu'il n'y en a plus (elle est barrée, ses cocktails s'en vont), la corriger, la retirer. Tout peut s'annuler.
- **Les cocktails.** 79 recettes, 21 sans alcool. Une recette ne paraît que si tout ce qu'il lui faut est dans la liste, le frais compris (menthe, citrons, oranges…) et quelle que soit la marque écrite (« Havana Club 3 ans » est un rhum). Seuls le sucre, le sel et les glaçons sont supposés à la maison. Un ingrédient facultatif qui manque disparaît de la recette. Le panneau d'ajout dit quelle chose en plus ouvrirait le plus de recettes.
- **Sur un téléphone** (`lib/ardoise.js`, pour l'hôte et pour les invités), tout se lit en entier sans rien ouvrir : aucun nom, aucun ingrédient, aucun onglet n'est coupé. Les noms ne descendent pas sous 17 pixels, les ingrédients pas sous 15. Une longue liste se range en pages entières, tournées du doigt ou avec les flèches du bas ; les rubriques restent en haut. Les boissons s'affichent par leur nom seul, sans photo (Geoffrey, 31/12). Les cocktails montrent leur photo, leur nom et tous leurs ingrédients, rangés par envie : sans alcool, fruités, frais, pétillants, corsés, gourmands (`ENVIES` dans `lib/cocktails.js`). Sur un grand écran, une liste de plus de trente boissons prend plus de place que les cocktails, qu'on feuillette.
- **« Surprends-moi »** : les verres défilent et s'arrêtent sur un cocktail faisable avec la liste, avec ou sans alcool. L'invité le commande d'un geste, l'hôte ouvre sa recette.

- **Partout la même.** La liste vit sur chaque appareil de l'hôte : les écrans de la soirée, la télécommande (rubriques « Qui veut quoi » et « Les boissons ») et cette page. Le geste le plus récent l'emporte. Un téléphone d'invité la lit, il ne peut pas la changer. Ouverte seule, sans écran de la soirée, la page répond elle-même aux téléphones ; son QR code est dans « ⋯ ».

Fichiers : `lib/boissons.js` (la liste, les commandes, le partage entre appareils, la télécommande ; mode d'emploi en tête), `lib/boissons-tel.js` (le téléphone d'un invité), `lib/ardoise.js` (la carte sur un téléphone, en pages), `lib/cocktails.js` (les recettes et la reconnaissance des noms : le fichier à retoucher pour ajouter une recette ou une marque), `boissons/boissons-page.js` et `boissons.css` (la page). Photos : `boissons/outils/cocktails.py` et `verres.py` (Blender, avec le studio de `bar/outils/`), `images.py`, `ardoise.py`.

Banc : `node boissons/outils/tboissons.mjs` (site sur 8800, relais local sur 8899 ; parties `page`, `poche`, `maison`, `seule`, `CAP=dossier` pour les captures).

Adresse : https://kastet26.github.io/canards/boissons/

## La bestiole de la fête

Une créature à fourrure qui vit sur le mur toute la soirée (`bestiole/`), dans l'esprit des animaux de compagnie électroniques, mais pour tout un groupe. C'est une appli « toute la soirée » : une tablette au mur, un PC ou la télé l'affichent, et chaque invité s'en occupe depuis son téléphone, par petites touches.

- **Trois jauges** (ventre, fête, câlins) baissent avec le temps. On les remonte en lui lançant un mets, en la caressant du doigt (ou en la chatouillant), en secouant son téléphone pour la faire danser. Plus il y a de danseurs en même temps, plus elle se déchaîne. Sur une tablette, on peut aussi la caresser directement sur l'écran.
- **Ses goûts** changent à chaque soirée : deux mets adorés, un détesté. Les invités les découvrent, et tous les téléphones les notent. Le piment lui fait cracher du feu.
- **Ses envies** tombent toutes les trois à cinq minutes, avec 80 secondes pour les exaucer : un mets précis, un câlin de quelqu'un qu'elle nomme, danser à trois, des chatouilles. Chaque envie exaucée compte, et elle gagne tour à tour un nœud papillon, un chapeau de fête, une guirlande lumineuse, des lunettes dorées et une couronne.
- **Délaissée**, elle réclame, puis boude en tournant le dos ou pleure. Si personne ne vient, elle fait une bêtise : elle gribouille sur la vitre, éteint la lumière ou retourne l'image. Les invités réparent ensemble, depuis leurs téléphones.
- **Sans téléphone pendant dix minutes**, elle s'endort et plus rien ne baisse. La soirée est gardée 14 heures sur l'appareil.

Fichiers : `creature.js` (le dessin en 3D : fourrure en couches, yeux, gestes, accessoires, quatre pelages), `moteur.js` (sa vie ; tous les réglages sont en tête, dans `REGL`), `ecran.js` et `ecran.css` (l'écran, les bêtises, plusieurs écrans), `sons.js` (sa voix, fabriquée sur place), `m.html` et `manette.js` (le téléphone). Un seul écran fait vivre la bestiole ; les autres (réglages, « Ouvrir sur un autre écran ») recopient. Le rendu s'allège seul si l'appareil peine. Bancs dans `outils/` (LISEZMOI.md).

## Le magicien de poche

Un magicien minuscule dans une tablette posée sur un support ou accrochée au mur (`magicien/`) : le Grand Zéphyrin, dont on ne voit que la baguette. Les invités choisissent une carte des yeux, ne touchent à rien d'autre qu'à la cloche, et il retrouve la carte. Aucun téléphone, tout le groupe peut jouer en même temps, tablette couchée ou debout.

- **Les vingt coups** : treize cartes sur le tapis, on en retient une ; la baguette frappe, chacun compte dans sa tête et sonne à 20.
- **Le chemin du hasard** : trente-six cartes, chacun choisit son départ et avance de carte en carte ; la prédiction attendait dans une enveloppe cachetée.
- **Le grimoire** : un nombre pensé, un petit calcul, une page pleine de cartes.
- Le programme du repos permet de choisir son tour ; sinon ils s'enchaînent, jamais deux fois le même de suite. Si personne ne touche la cloche pendant trois minutes, tout se range.

Comment ça marche n'est pas écrit ici : ce dépôt est public, et un tour expliqué est un tour perdu. Chaque donne est vérifiée par `tours.js` avant d'être montrée.

Fichiers : `tours.js` (les donnes et leur vérification, sans affichage), `textes.js` (tout ce que dit le magicien : le fichier à modifier pour changer un mot), `scene.js` (tapis, cartes, baguette, cloche, bandeau), `numeros.js` (le déroulé de chaque tour, le repos, les coulisses), `sons.js` (sons fabriqués par programme), `assistant.js` et `a.html` (liaison facultative, éteinte par défaut). Réglages dans les coulisses (le fleuron en haut à droite) : son, rythme des coups, délai de retour au repos, tours au programme ; gardés dans la tablette (`mag_regl`).

Images : cartes de Byron Knoll (domaine public), index français et dos dessinés par `outils/cartes.mjs` ; chapeau, cloche, baguette et enveloppe calculés avec Blender (`outils/objets.py`) ; assemblage par `outils/images.py`.

Bancs : `node magicien/outils/verif.mjs 20000` rejoue 20 000 donnes de chaque tour dans tous les cas possibles (toutes les cartes pensées, tous les départs, tous les nombres) ; `node magicien/outils/tmagicien.mjs` joue les tours dans un vrai navigateur (site sur le port 8800, relais local sur 8899 ; 96 contrôles, tablette couchée et debout). Adresse : `?tour=coups|chemin|parchemin`, `?graine=12` (rejoue la même donne), `?vite=5`.

Adresse : https://kastet26.github.io/canards/magicien/

## Le bouton interdit

Un gros bouton rouge sur une tablette accrochée au mur, au milieu du passage (`bouton/`) : « Ne pas appuyer ». Chaque appui déclenche autre chose, et le compteur retient le nombre de coupables. Rien à expliquer aux invités, aucun téléphone.

- **Les petites bêtises** : il supplie (et se vexe si on insiste), il donne un gage parmi 38, il s'enfuit sous le doigt, il se dédouble, il se déguise en bouton vert, il pose des questions absurdes, il boude, il s'enferme sous une cloche de verre, il simule une panne.
- **Les grands moments**, espacés d'au moins quatre minutes (réglable) : le noir total (la tablette, les autres écrans et les lampes, dix secondes), l'alarme générale (« Quelqu'un a appuyé » sur tous les écrans), la bougie qui remplace le bouton. Au centième appui (30, 50, 100 ou 200), le grand final.
- **La bougie** s'éteint quand on souffle vraiment dessus : le micro de la tablette n'est ouvert que pendant ce moment-là, il ne mesure que la force et la gravité du bruit, rien n'est enregistré ni envoyé. Micro refusé, absent, ou fête trop bruyante : on pince la mèche avec les doigts.
- **Le 31 décembre**, il se tient tranquille de 23 h 50 à minuit dix : il montre les minutes qui restent, refuse les appuis, et garde un éventuel grand final pour après.
- **Le clignotement rapide** (environ sept éclairs par seconde sur les écrans) peut déclencher une crise chez une personne épileptique photosensible. Il est permis au départ, sur décision de Geoffrey pour ce jeu-là seulement ; un réglage, montré dès l'accueil, le remplace partout par une lueur lente. Les lampes, elles, ne clignotent jamais vite : le garde-fou de `lumieres/` reste entier.

Les réglages et les essais s'ouvrent par un appui long sur le compteur.

**Les lampes** ne reçoivent qu'un « signe » (`LUM.signe`, voir « Les lumières de la maison ») : une suite d'étapes que le programme du PC joue seul avant de rendre les lampes. Le noir dure donc quinze secondes au plus et se termine même si la tablette s'éteint au milieu. Par défaut les lampes descendent à 3 % ; pour un noir complet, cocher « Autoriser le noir complet » sur la page des lumières. Si la tablette n'a pas la clé des lumières, un écran de la soirée qui l'a transmet le signe.

**Les autres écrans** : la tablette doit partager leur soirée (démarrage guidé, « Tablette », « Le bouton interdit », puis un scan avec le téléphone). `ensemble/bouton.js` affiche alors le noir, l'alarme et le final. Un jeu, une alerte, les Oscars ou l'approche de minuit sur un écran : le bouton garde ses bêtises pour lui.

Fichiers : `effets.js` (chaque bêtise est une fonction : c'est là qu'on en ajoute une), `textes.js` (tout ce qu'il dit, et les gages : le fichier à modifier pour changer un mot), `bouton.js` (scène, appui, choix de la bêtise suivante, 31 décembre, réglages), `bougie.js` (la flamme, l'oreille qui reconnaît un souffle), `liaison.js` (écrans et lampes), `partage.js` et `sons.js` (dessins et bruitages, communs à la tablette et aux écrans). Les images se recalculent avec Blender : `outils/images.py` puis `outils/prepare.py`.

Banc : `node bouton/outils/tbouton.mjs` (site sur le port 8800, relais local sur 8899, et `lumieres/outils/salle.py --relie` pour les lampes ; 90 contrôles environ, une minute et demie : chaque bêtise, vrai micro avec souffle, musique et voix, trois écrans, lampes, minuit). Adresse : `?essai` (sans l'accueil), `?effet=noir`, `?vite=5`, `?date=2026-12-31T23:55:00`.

Adresse : https://kastet26.github.io/canards/bouton/

## Le distributeur

Un distributeur automatique sur la tablette du mur (`distributeur/`), avec douze articles absurdes derrière la vitre : câlin en conserve, courage liquide, boîte mystère, silence en bocal, talent de danse, dignité d'occasion, compliments surgelés, excuse en spray, chaussette célibataire, caillou, sans gêne, canard de conseil. Aucun téléphone, rien à expliquer.

- On tape deux chiffres (ou on touche l'article), la machine réclame un paiement (une grimace, un clin d'œil, un pas de danse…), le ressort tourne, l'article bascule et tombe dans la trappe. Un ticket dit ce que l'on a gagné : un bon, un défi, un pouvoir, un gage, une question…
- Une fois sur trois, l'article se coince contre la vitre : il faut la tapoter vite, à plusieurs (il ne sert à rien de taper fort). Personne ne tape : la machine s'en charge au bout de 17 secondes.
- Des numéros hors étiquettes (00, 42, 77, 99…), et un cadeau pour qui insiste sur la vitre. Le 99 éteint la machine.
- Tablette couchée ou debout. Réglages par un appui long sur l'enseigne : son, paiement, articles coincés.

Fichiers : `textes.js` (les 108 tickets et tout ce que dit la machine : le fichier à modifier pour changer un mot), `machine.js` (le déroulé, la vitrine, l'afficheur à diodes), `sons.js` (bruits fabriqués dans la page), `places.js` (la place des touches et des cases, écrite par `outils/images.py`). Images : `outils/etiquettes.mjs`, `articles.py`, `machine.py`, `spire.py`, puis `images.py`.

`window.SURPRISE.occupe()` dit si quelqu'un s'en sert : c'est ce que lit la rotation de la tablette du mur.

Banc : `node distributeur/outils/tdistri.mjs` (site sur le port 8800 ; parties `couche`, `debout`, `codes`, `billets`, `tel`). Adresse : `?essai` (tout va plus vite).

Adresse : https://kastet26.github.io/canards/distributeur/

## Le devin dans sa boule

Une boule de cristal sur la tablette du mur (`devin/`), avec un vieux devin de fumée enfermé dedans. On pense à quelqu'un (célébrité, héros de film ou de dessin animé, ou un invité de la soirée), on répond par oui, plutôt oui, aucune idée, plutôt non ou non, et il trouve, le plus souvent en dix à vingt questions. Tout est dans la page : aucun compte, aucune clé, aucun service appelé.

- **Le ciel** : une étoile par personnage qu'il connaît (3 043, plus les invités). Elles s'éteignent à chaque réponse. **Le visage** change avec ce qu'il pense : il plisse les yeux quand il doute, il les ouvre grand quand il tient quelqu'un.
- **La question qui tue** : juste avant de donner le nom, une question qui ne va qu'à ce personnage. Il y en a une pour chacun.
- **Les mauvaises réponses** : une ou deux réponses fausses ne le perdent pas, et il dit ensuite lesquelles (« tu m'as mal répondu à la question 4 »).
- **Les invités** : « Me présenter au devin », un prénom, neuf questions et une phrase à choisir. Il en faut six ou sept pour que ce soit intéressant. Tout reste dans la tablette.
- **Quand il perd** : trois noms refusés, il donne sa langue au chat et demande qui c'était, avec une question dont la réponse est oui. Il s'en souvient la fois suivante.
- Tablette couchée ou debout. Réglages par un appui long sur la boule au repos : son, invités, personnages appris, score de la soirée.

Fichiers : `outils/base/` (les personnages, une ligne chacun : nom, dates, étiquettes, question qui tue ; `questions.txt`, les 233 questions et leurs règles ; `tres-connus.txt`), à recompiler par `node devin/outils/base.mjs`, qui écrit `base.js`. `moteur.js` (il choisit la question et tient les probabilités), `textes.js` (tout ce qu'il dit, et les questions aux invités), `boule.js` (le visage de fumée et les étoiles, en WebGL), `devin.js` (le déroulé), `sons.js`. Images : `outils/visage.py` (le visage, d'après le corps de base de MakeHuman, CC0), `outils/decor.py` (la table, avec Blender), puis `images.py` et `icones.py`.

`window.SURPRISE.occupe()` dit si quelqu'un joue : c'est ce que lit la rotation de la tablette du mur.

Bancs : `node devin/outils/tmoteur.mjs` (des centaines de parties simulées, avec ou sans erreurs de réponse), `node devin/outils/tdevin.mjs` (la vraie page, site sur le port 8800 ; parties `veille`, `partie`, `erreur`, `invite`, `perdu`). Adresse : `?essai` (tout va plus vite).

Adresse : https://kastet26.github.io/canards/devin/

## Le scanner corporel

Une console de laboratoire sur la tablette du mur (`scanner/`), le « Véritomètre 3000 ». On pose la main sur la plaque, un rayon la parcourt cinq secondes, un corps en fils de lumière se balance sur le moniteur avec trois trouvailles (« Foie : en réunion »), et le rapport remplit la tablette : trois ingrédients en pour cent, un diagnostic, une ordonnance à suivre tout de suite, un coup de tampon.

- « Comparer avec quelqu'un » : une deuxième main, et la machine donne la compatibilité des deux sujets.
- Une paume entière perd souvent le contact aux yeux d'une tablette : le scan continue alors tout seul. Main levée pour de vrai : elle la réclame deux secondes, puis rend un rapport d'impatient. Sept doigts ou plus : un rapport de groupe. Une fois sur sept environ, un rapport rare (royal, extraterrestre, trois chats dans un manteau…).
- Le record de la soirée et le nombre de sujets passent au repos ; ils repartent de zéro à midi.
- Tablette couchée ou debout. Réglages par un appui long sur le nom de la machine : son, durée du scan, durée du rapport.

Fichiers : `textes.js` (tous les mots : le fichier à modifier), `scanner.js` (le déroulé, le moniteur, la plaque, le rapport), `sons.js`, `places.js` (écrit par `outils/images.py`). Images : `outils/corps.py` (le corps et la main, d'après le corps de base de MakeHuman, CC0), `outils/console.py`, puis `images.py`.

Banc : `node scanner/outils/tscanner.mjs` (site sur le port 8800 ; parties `main`, `duo`, `textes`, `tel`). Adresse : `?essai` (tout va plus vite), `&rare` (que des rapports rares).

Adresse : https://kastet26.github.io/canards/scanner/

## L'ascenseur

Une cabine d'ascenseur sur la tablette du mur (`ascenseur/`). On touche un étage, de −2 à 12 : la musique d'attente démarre, les étages défilent, un message absurde s'affiche, et les portes s'ouvrent sur une vraie photo qui bouge (la vache mâche, le mammouth balance la trompe, le gorille respire), avec son ambiance, un mot et une chose à faire. On peut tirer sur l'image du bout du doigt. Plusieurs étages demandés se suivent (cinq au plus).

- **Le 13** : il refuse deux fois, puis cède. La lumière tombe, les portes s'entrouvrent, deux yeux… Une fois sur deux, c'était la vache. L'autre fois, un grand cri et une longue chute. Une fois visité dans la soirée, il ne refuse plus qu'une fois.
- **Le reste** : une petite panne entre deux étages, de temps en temps ; un bouton de fermeture qui ne sert à rien ; une alarme qui répond ; le compte des étages visités (seize, remis à zéro à midi).
- Quand personne ne touche, les portes s'ouvrent toutes seules, sans bruit, sur un étage au hasard.
- **Les coulisses** : appui long sur l'afficheur, au-dessus des portes. Son, musique, frayeur du 13 (décochée : seulement la vache), durée d'ouverture des portes.
- **Lampes** : seul l'étage 13 leur parle (pénombre passagère, sous le garde-fou du programme). Rien ne clignote vite.

Fichiers : `etages.js` (les étages, tous les mots et les mouvements : le fichier à modifier), `ascenseur.js` (le déroulé), `vues.js` (la photo qui vit, en WebGL : des poignées tirent sur l'image ; sans WebGL, la photo reste fixe), `sons.js`, `places.js` (écrit par `outils/images.py`). Images : `outils/cabine.py` (Blender), puis `images.py` ; photos : `outils/photos.py`, auteurs dans `img/AUTEURS.md` ; musique et ambiances : `outils/sons.py`.

Pour ajouter un étage : une photo dans `img/etages/`, son auteur dans `img/AUTEURS.md` et `auteurs.js`, un son dans `son/`, et un bloc dans `etages.js`. Les boutons, eux, sont dans l'image de la cabine.

Banc : `node ascenseur/outils/tascenseur.mjs` (site sur le port 8800 ; `PARTIE=voyage|treize|textes|repos`). Adresse : `?essai` (tout va plus vite).

Adresse : https://kastet26.github.io/canards/ascenseur/

## Les surprises de la tablette du mur

Le rôle « Tablette du mur » des écrans de la soirée (`ensemble/?r=mur`, ou GeoBoum perso sur la tablette, « Tablette », « Les surprises de la soirée ») fait défiler les surprises, une à la fois : le devin dans sa boule à l'arrivée (19 h), la bestiole pendant le repas (20 h 30), le distributeur et le bouton interdit pendant la fête (22 h 30), l'ascenseur en fin de nuit (2 h). De temps en temps, une autre fait une apparition de trois minutes. Un rideau de velours se ferme, annonce la suivante, et se rouvre quand elle est prête.

- Elle ne change jamais sous les doigts de quelqu'un : deux minutes sans que personne la touche, et la page qui dit que rien n'est en cours (`window.SURPRISE.occupe()`). Rien ne bouge non plus pendant une alerte, minuit ou un jeu lancé dessus.
- Le scanner corporel ne passe plus tout seul depuis le 31 décembre : on l'ouvre depuis la télécommande ou depuis GeoBoum perso.
- La télécommande a une rubrique « La tablette du mur » : surprise suivante, garder celle-ci, en montrer une tout de suite, passer à un autre moment de la soirée, régler les heures.
- La bestiole y est la même que sur la télé : la tablette la recopie, et les caresses partent à l'écran qui la tient. Si cet écran s'éteint, la tablette la reprend.
- La barre du haut ne descend que la première minute, puis en touchant trois fois de suite tout en haut de l'écran.

Pour ajouter une surprise : une ligne dans `ensemble/surprises.js` (la liste, les moments, les durées). L'écran : `ensemble/tablette.js` ; la télécommande : `ensemble/tablette-tele.js` ; le rideau : `ensemble/outils/rideau.py`.

Banc : `node ensemble/outils/ttablette.mjs` (site sur 8800, relais sur 8899 ; parties `tourne`, `commande`, `bestiole`, `debout`).

## Le tableau vivant

Un portrait ancien qui vit, sur une tablette accrochée au mur (`tableau/`) : le *Portrait d'un jeune homme* de Bronzino, peint vers 1530 (The Metropolitan Museum of Art, domaine public). Aucun téléphone, aucun arbitre, rien à lancer : on ouvre la page, on donne quelques prénoms, on choisit « Avec le micro » ou « Sans le micro », et il reste là toute la soirée.

- **Il regarde.** Ses yeux suivent le doigt qui se promène sur l'écran. Avec la caméra de la tablette (facultative, éteinte au départ, à allumer dans les réglages), il suit les visages des gens qui passent, se penche quand on s'approche trop, reprend la pose quand la pièce est vide, puis s'endort. L'image de la caméra est réduite à 320 points de large, regardée cinq fois par seconde dans l'appareil et aussitôt oubliée : rien n'est enregistré, rien n'est envoyé (`vision.js`, `vision/fil.js`, détection pico.js).
- **Il réagit.** Un doigt sur le nez : il louche. Dans l'œil : il le ferme. Sur la bouche : il rougit. On peut lui tirer la joue, le chatouiller, lui donner le tournis en tournant autour de son visage, chasser la mouche qui se pose sur son nez. Au bout de six tapes, il boude et tourne la tête.
- **Il triche.** Dès que personne ne le regarde, un détail change : nez rouge, lunettes noires, moustache, béret devenu rouge, araignée, yeux bleus, tableau de travers… 22 changements, du plus voyant au plus discret. Si on ne le quitte pas des yeux, il crie « Derrière vous ! » et change pendant qu'on se retourne. Le premier qui touche ce qui a changé marque 1 à 3 points (un de plus en moins de 45 secondes), écrit son prénom, et le classement « Les yeux de lynx » s'ouvre en touchant le cartel de laiton, avec les réglages (son, caméra, rythme du jeu, farces discrètes, cadre).

- **Il parle, il entend, il commente** (`vie.js`, `oreilles.js`). Ce qu'il dit s'ouvre dans une bulle, la bouche bouge, sans aucune voix (la voix marmonnée du début a été retirée le 29/12 : elle déplaisait). Son humeur suit l'heure : guindé en début de soirée, taquin vers 21 h, déchaîné de 23 h à 1 h 30, puis fatigué, puis bon à ramasser. L'hôte donne quelques prénoms à l'accueil (ou dans les réglages) et il lâche des commentaires sur les invités, taquins ou gentils au choix. Avec le micro de la tablette (facultatif), il sursaute aux cris, veut savoir ce qui fait rire, râle quand c'est trop fort et danse sur la musique ; le micro ne sert qu'à mesurer le niveau du bruit et les battements, rien n'est enregistré, envoyé ni reconnu. À minuit le cartel compte les dix dernières secondes, et dans la nuit du 31 décembre c'est « Bonne année ! », chapeau pointu et confettis. Pour ajouter une phrase : `TEXTES.humeurs`, `TEXTES.entend`, `TEXTES.commentaires` (`{n}` et `{m}` sont remplacés par des prénoms ; éviter tout accord au masculin ou au féminin). `?date=2026-12-31T23:59:40` fait comme s'il était cette heure-là.

- **Il change de personnage** (`roles.js`). Toutes les quelques minutes le noir se fait une demi-seconde, et quand la lumière revient il est le capitaine (bicorne, bandeau, anneau d'or), la duchesse (couronne, perle), le détective (monocle, pipe), le grand chef (toque, moustache) ou le bébé grognon (tétine), avec son cartel, sa mine, sa voix et ses phrases ; puis il redevient lui-même. Le jeu met de côté les changements qui se poseraient sur son costume. Réglage « Il change de personnage » (souvent, de temps en temps, jamais). Ajouter un personnage : une entrée dans `ROLES`, et ses accessoires dans `outils/objets.py` puis `personnages()` de `outils/accessoires.py`.

Comment c'est fait : la tête est recomposée à chaque image (globe de l'œil, iris, reflet, paupière choisie parmi huit ouvertures, accessoires), puis tableau et tête sont dessinés sur deux filets de triangles que le programme déforme (tête qui tourne, sourire, sourcils, joues, mâchoire, respiration, peau tirée par un doigt). WebGL 1 seulement, 30 images par seconde au plus : c'est fait pour une tablette modeste.

Fichiers : `rendu.js` (le dessin, mode d'emploi en tête), `tableau.js` (sa vie : regard, gestes `GESTES`, changements `CH`, metteur en scène `regie`, scores), `textes.js` (tout ce que dit le cartel, et la liste des changements avec leurs points), `sons.js`, `rig.js` et `acc.js` (repères fabriqués, ne pas retoucher à la main). Les images se refabriquent avec `outils/` : `fabrique.py` (toile, tête, planche des yeux, à partir de l'original du musée et des repères de `rig.py`), `objets.py` (accessoires en volume, Blender), `accessoires.py` (planche des accessoires et leur place), `cadre.py` (le cadre doré, Blender).

Pour ajouter un changement : son image et sa place dans `accessoires.py`, une entrée dans `CH` (`tableau.js` : zone à toucher, objets montrés ou expression tenue) et sa ligne dans `TEXTES.changements` (`textes.js`). Adresse : `?vite=8` accélère la soirée pour les essais, `?essai=1` saute l'accueil.

Banc : `node tableau/outils/ttableau.mjs` (site servi sur le port 8800 ; 79 contrôles : farces au doigt, les 22 changements, scores, caméra simulée, tablette debout et couchée ; `FILM=visage.y4m` essaie la vraie détection avec une fausse caméra).

## La nappe vivante

Une rivière projetée sur la table du repas (`nappe/`) : elle entre par un bout de la table, contourne les assiettes et ressort de l'autre côté. Il faut un vidéoprojecteur au-dessus de la table (ou un miroir incliné), une nappe blanche unie et une pièce peu éclairée. Aucun jeu, aucun arbitre : on la lance et elle vit toute seule pendant le repas.

Ce qu'on voit : des carpes et des bancs de vairons qui nagent autour des verres, des nénuphars qui s'ouvrent, des libellules et des papillons, des pétales dans le courant. Toutes les 35 à 80 secondes, une surprise : une carpe saute par-dessus une assiette, les carpes font une ronde, il pleut, un bateau en papier s'arrête devant un convive et lui laisse un petit mot, des lanternes flottent (la nuit). Le jour, le soir et la nuit se suivent (12, 8 et 14 minutes), ou restent fixes. Sous chaque assiette, une lumière blanche pour voir ce qu'on mange (réglages : lumière, rien, mousse).

Installation, une seule fois (tout est gardé dans l'appareil) :

1. choisir la table : ronde de 120 cm, avec une rallonge (154,5 × 120) ou deux (189 × 120), ou une autre à mesurer ; puis le nombre de convives, de 2 à 12 ;
2. **caler l'image** : amener les repères 1 à 4 au bord de la nappe (à la souris, au clavier avec 1 à 4 et les flèches, ou depuis le téléphone). L'image se redresse même si le projecteur est de travers. Ajouter ou retirer une rallonge ne demande pas de recommencer ;
3. **placer les couverts** : glisser chaque rond sous la vraie assiette et le vrai verre. Rien ne détecte la vaisselle : c'est ce qui dit à la rivière où passer.

Le QR code de l'accueil ouvre la télécommande (`m.html`) : jeter du pain aux poissons en touchant l'eau, lancer une surprise, changer l'heure, placer les couverts et caler l'image debout devant la table. Liaison par les mêmes relais MQTT que les jeux à téléphones, avec un code propre à l'appareil.

Au clavier : `→` une surprise, `I` le calage, clic sur l'eau pour du pain. La barre du bas disparaît quand la souris ne bouge plus.

Fichiers : `table.js` (la forme, les places, le chemin de l'eau calculé autour des couverts, le calage), `rendu.js` (l'eau en WebGL 2 : fond, profondeur, reflets, rides, lumières), `vie.js` (poissons, plantes, surprises : `VIE.moment('saut')`), `textes.js` (les mots du bateau), `sons.js` (le bruit de l'eau), `nappe.js` (écran, réglages, heures), `manette.js` (téléphone), `lutins.js` (fabriqué). Les images sont calculées avec Blender par `outils/` (`pip install bpy` ; `fond.py`, `mousse.py`, `plantes.py`, `animaux.py`, `objets.py`, puis `eau.py` et `atlas.py`).

Ajouter une surprise : un cas dans `moment()` de `vie.js`, son nom dans la liste du metteur en scène, et dans `moments` de `ambiances.js` (boutons de l'écran et du téléphone). Un autre décor pour la table se déclare dans `ambiances.js` : voir « Le train miniature ».

Banc : `node nappe/outils/tnappe.mjs` (site sur le port 8800, relais MQTT local sur 8899 ; formes de table, 2 à 12 convives, vie des poissons, calage, couverts, téléphone ; `CAP=dossier` garde des images).

Adresse : https://kastet26.github.io/canards/nappe/

Le téléphone de la table change de décor sans toucher à l'écran (ordre `decor`, `changeDecor()` dans `nappe.js`). `<html data-seul>` (table et hotte) : ce téléphone ne suit pas les jeux de la soirée. Une carte de `menu.html` marquée `data-projete` est proposée par la télécommande de la soirée, qui mène ensuite aux réglages du décor (`lib/retour-tele.js` en ramène). Banc : `node nappe/outils/ttelephone.mjs`.

## Le train miniature

Le deuxième décor pour la table du repas (`nappe/?ambiance=train`) : un train à vapeur roule entre les assiettes et les verres, dans un village enneigé, autour d'un lac gelé. Même page que La nappe vivante, donc même table, même calage, mêmes couverts et même télécommande : ce qui est réglé pour l'une vaut pour l'autre. L'écran de départ passe de l'une à l'autre.

Ce qu'on voit : la locomotive et ses wagons (court, moyen ou long), la fumée, les patineurs, les passants, le passage à niveau. Le train s'arrête en gare tous les deux tours. Toutes les 40 à 85 secondes, une surprise : le train s'arrête devant un convive et lui livre un colis avec un petit mot, il file en express, il attend un cerf arrêté sur la voie, une montgolfière traverse la table, il neige fort ; la nuit, feu d'artifice ou aurore boréale. Fin du jour, nuit et jour se suivent (7, 16 et 9 minutes) ; les fenêtres, les lampadaires et le phare s'allument dès le soir. Toucher le train le fait siffler, toucher une maison éteint ou rallume ses fenêtres, toucher la neige lance une boule.

Fichiers (`nappe/train/`) : `voie.js` (la boucle calculée autour des couverts, les tunnels sous ce qui barre la route, la gare, le lac, les maisons, les sapins), `sol.js` (la neige et la glace), `vie.js` (le train et tout ce qui bouge), `textes.js` (les mots des colis), `sons.js`, `lutins.js` (fabriqué). Images calculées avec Blender : `outils/train.py`, `village.py`, `nature.py`, puis `sol.py` et `atlas.py`.

Ajouter un décor : une entrée dans `nappe/ambiances.js` (mots, surprises, lumières, fichiers à charger). Ses fichiers donnent `LUTINS`, `TEXTES`, `VIE`, `SONS` et, s'il n'y a pas d'eau, `DECOR` (la passe du sol, lue par `rendu.js`) et `terrain(objets)`.

Banc : `node nappe/train/outils/ttrain.mjs` (mêmes besoins que celui de la nappe ; 20 s).

Adresse : https://kastet26.github.io/canards/nappe/?ambiance=train

## La table qui craque

Le troisième décor pour la table du repas (`nappe/?ambiance=craque`). La nappe devient un plateau de chêne ordinaire. Trois coups sourds, des fissures courent entre les assiettes, les morceaux de bois tombent et un gouffre s'ouvre sous les plats ; les assiettes et les verres restent sur des îlots de bois. Au bout d'une cinquantaine de secondes, les morceaux remontent, l'or referme les fissures et la table est comme neuve. Le tout recommence après 20 à 40 secondes de calme ; une fois sur quatre, ce n'est qu'une fausse alerte.

Trois mondes se suivent : la lave et son serpent, l'œil géant qui regarde les convives et ses tentacules, le vide étoilé et sa baleine. « La casse » règle les dégâts : des fissures seulement, des trous, ou tout s'effondre. Toucher le bois le fend, et au cinquième coup au même endroit il cède ; toucher le trou y jette un éclat de bois. Même table, même calage, mêmes couverts et même télécommande que les deux autres décors.

La profondeur : pour chaque point ouvert, `sol.js` suit le regard d'un œil placé 1,30 m au-dessus du milieu de la table, jusqu'à la paroi ou au fond. Cet œil se déplace lentement, donc les parois glissent les unes derrière les autres. L'effet est le plus fort pour quelqu'un debout près de la table.

Fichiers (`nappe/craque/`) : `faille.js` (le découpage du bois autour des couverts, l'instant où chaque morceau tombe), `sol.js` (le bois, les fissures, le gouffre et les trois fonds), `vie.js` (la mise en scène, les morceaux, les bêtes), `textes.js` (les mots), `sons.js`, `lutins.js` (fabriqué). Images calculées avec numpy, sans Blender : `outils/textures.py`, `outils/betes.py`, puis `outils/atlas.py`.

Banc : `node nappe/craque/outils/tcraque.mjs` (mêmes besoins que celui de la nappe ; une minute).

Adresse : https://kastet26.github.io/canards/nappe/?ambiance=craque

## Les yeux dans le noir

Une créature projetée sur la hotte de la cuisine (`hotte/`) : deux yeux sur la hotte, une bouche sur le carrelage du fond. Elle vit seule pendant des heures et les invités jouent avec elle depuis leur téléphone. Pensée pour un petit projecteur et un Fire Stick : grandes formes, fond noir, dessin en WebGL 1 sans calque caché, image de 960 points de large au départ sur un Fire Stick, qui baisse seule si l'appareil peine.

**Sur un Fire Stick** : ouvrir l'adresse dans le navigateur Silk, touche Menu puis « Plein écran », et mettre l'économiseur d'écran sur « Jamais » (Réglages, Affichage et sons). La page de départ montre le code de la télécommande de l'hôte.

- **Le calage** : dix ronds, 1 à 6 autour de la hotte (deux pans), 7 à 10 sur le carrelage ; « Tout » les déplace ensemble. Depuis le téléphone de l'hôte, ou au pointeur : un clic choisit un rond, le suivant le pose. Les yeux se règlent à part. Tout est gardé dans le navigateur.
- **Sa soirée** : somnolente l'après-midi, curieuse à 17 h 30, affamée à 20 h, en fête à 22 h 30, folle à 1 h 30, endormie à 3 h. Une petite action toutes les 13 à 28 s, une vraie surprise toutes les 5 à 9 minutes, l'heure qui sonne, une nouvelle couleur ou de nouveaux yeux toutes les 50 minutes. Le 31 décembre à 23 h 59, le compte à rebours part seul.
- **Les invités** (second code, à montrer sur la hotte ou sur le téléphone de l'hôte) : douze choses à lui lancer, chacune avec son effet, la chatouiller, lui faire peur, taper le rythme pour la faire danser, voter.

Fichiers : `rendu.js` (peau, œil, bouche en deux couches, givre, lutins), `vie.js` (humeurs, scènes : `VIE.moment('mouche')`, `VIE.mange('piment')`), `hotte.js` (calage, réglages, téléphones, vote), `sons.js` (bruits calculés, sans voix), `m.html` et `manette.js` (hôte et invités). Images : `outils/matieres.py` (numpy) et `outils/bouchees.py` (Blender). Ajouter une scène : une fonction génératrice dans `SC`, et son nom dans `GRANDS` ou `PETITS`.

**Elle s'échappe sur la table** (`hotte/pont.js`, `nappe/visite.js`, `lib/paire.js`) : quand la hotte et la table du repas sont projetées en même temps, son œil tombe, sort de l'image de la cuisine et arrive en roulant entre les assiettes, dans n'importe quel décor. Il regarde les convives, se cache derrière un verre, saute quand le train passe ou qu'un gouffre s'ouvre. Sa langue peut aussi venir lécher un plat, ou ses petits yeux courir partout. Pendant ce temps la créature est borgne et cherche son œil. Taper sur l'œil depuis le téléphone de la table le fait fuir, et elle a mal dans la cuisine ; ce qu'on lui donne à manger se voit sur l'œil (il gèle avec le glaçon, rougit avec le piment). Trois coups, ou un peu plus d'une minute, et il rentre.

- **Relier les deux** : scanner avec le même téléphone le code de l'hôte de la hotte et celui de la table, dans l'ordre qu'on veut. Une seule fois suffit. Le côté de la cuisine se choisit dans l'onglet « Caler » de la table, le côté de la table dans « Régler » de la hotte.
- **Si l'une des pages manque** : la hotte joue seule, comme avant. Si la table s'éteint pendant une visite, l'œil revient de lui-même au bout de 12 secondes. À minuit, la créature a toujours ses deux yeux.
- **Banc** : `node nappe/outils/tvisite.mjs` (`oeil`, `autres` ou `pannes` pour une partie).

Banc : `node hotte/outils/thotte.mjs` (site sur le port 8800, relais MQTT local sur 8899 ; `vie` ou `tel` pour une moitié, `CAP=dossier` garde des images).

Adresse : https://kastet26.github.io/canards/hotte/

Depuis un téléphone recopié sur le projecteur : `RENDU.boite()` garde l'image en 16 × 9 sur toute la largeur d'un écran plus allongé (le haut et le bas qui dépassent ne sont pas montrés), et le calage se fait au doigt en tirant les ronds.

## La hotte qui n'existe plus

La hotte de la cuisine s'ouvre sur l'espace (`espace/`). Une vraie scène 3D, calculée en direct du point de vue du projecteur : les carreaux qui s'arrachent sont à la place des vrais. Le ciel (nébuleuse, étoiles, cinq planètes, anneaux, lune, Terre) est calculé en direct. Prévue pour un ordinateur relié au projecteur en HDMI (WebGL 2) : la scène est calculée sur 1920 points de large au plus ; si l'ordinateur peine, elle perd d'abord du lissage, puis un peu de points, sans descendre sous 1190, et l'image est agrandie proprement à la taille de l'écran.

- **Le calage** : quatre coins, A à D, sur la face de la hotte ; le carrelage, le robot et le meuble suivent en perspective. S'il reste un décalage, « Régler point par point » donne quatorze points. À la souris, aux flèches (Maj pour aller plus vite), ou depuis le téléphone de l'hôte. La touche I le rouvre. Le robot blanc, le meuble et le plafond ne reçoivent pas d'image.
- **Seule** : fermée une minute environ, avec une ligne de lumière qui suit les arêtes, puis ouverte cinq minutes environ sur un ciel calme. Un grand moment toutes les huit minutes environ : le vide aspire la cuisine, ou tout explose et un autre monde apparaît. Tout finit par un claquement qui remet la hotte à neuf. Trois rythmes.
- **Les invités** : écarter deux doigts ouvre la hotte, un doigt (ou pencher le téléphone) tourne la planète et fait dériver les carreaux, un vœu passe en étoile filante avec le prénom, et tirer à cinq en même temps (réglable ; tous, s'ils sont moins nombreux) fait tout exploser.
- **Minuit** : le 31 décembre à 23 h 58, l'horloge géante arrive seule, compte les dix dernières secondes, puis les prénoms de tous les vœux passent dans le ciel. À répéter depuis « Régler ».

Fichiers : `monde.js` (caméra, calage, pans pliés, carreaux, halos ; ne fait que dessiner un état), `glsl.js` (lumière, espace, décors), `dims.js` (océan, lave, forêt, horloge), `vie.js` (le déroulé : `VIE.moment('aspire')`, `VIE.moment('explose',2)`), `espace.js` (calage, réglages, téléphones), `sons.js`, `m.html` et `manette.js`. Les trois décors sont calculés avec Blender en plusieurs éclairages séparés plus la profondeur, et animés en direct par la page : `outils/` (voir `outils/LISEZMOI.md`).

Netteté : l'espace est dessiné par un seul nuanceur, que l'anticrénelage de la carte graphique ne touche pas ; chaque bord y calcule sa propre couverture (`Boule.k`, `dens`). Dans les mondes, `avance` prolonge le fond derrière un contour au lieu d'étirer le bord. Les découpes (ailes, objets cachés par le décor) sont fondues par `cou`. En sortie, `mLisse` adoucit les dernières marches et `mAgrandit` agrandit sans flou. À garder pour toute nouvelle forme.

Banc : `node espace/outils/tespace.mjs` (site sur le port 8800, relais MQTT local sur 8899 ; `vie`, `cale`, `tel` ou `image` pour une partie, `CAP=dossier` garde des images).

Adresse : https://kastet26.github.io/canards/espace/ . `?marche` saute l'accueil, `?leger` allège le dessin.

## Le tombeau du pharaon

Un escape game au sol, pour 2 à 12 joueurs (`tombeau/`). L'image projetée est la salle du tombeau vue de dessus ; chaque téléphone reçoit des indices et des boutons que personne d'autre n'a. Il faut donc se parler, sans montrer son écran. Le sable avance depuis les murs : c'est le chrono (20, 15 ou 11 minutes selon la difficulté votée sur les téléphones). Chaque erreur fait gagner du terrain au sable.

Six salles, tirées au sort à chaque partie (`enigmes.js`) : la porte aux signes (retrouver un ordre à partir d'indices répartis), le couloir des pièges (chacun ne voit que quelques pièges et n'a que certaines flèches), la balance d'Anubis (les poids sont connus de ceux qui ne peuvent pas poser l'amulette), les miroirs de Râ (renvoyer le rayon sur le seul joyau qui n'est pas maudit), le mur des sceaux (décrire un hiéroglyphe pour qu'un autre le retrouve), le nom du pharaon (déchiffrer le cartouche lettre par lettre), puis tout le monde lâche son écran en même temps pour ouvrir le sarcophage.

Sans arbitre : le départ se fait quand tout le monde a touché « Je suis prêt » (ou au bout du compte à rebours), le Sphinx donne un coup de pouce quand une salle dure trop, les indices d'un joueur qui s'en va passent aux autres et un retardataire en reçoit. Trésor ou ensevelissement, puis une nouvelle partie se prépare toute seule.

- `enigmes.js` : les règles des six salles, sans affichage (se teste avec Node). `scene.js` : le décor three.js. `ecran.js` : le déroulé et les textes au sol. `sons.js` : musique et bruitages fabriqués par le navigateur. `m.html` et `manette.js` : le téléphone.
- Les hiéroglyphes viennent de la police Noto Sans Egyptian Hieroglyphs, réduite aux signes utilisés (`polices/hieroglyphes.woff2`). Si un nouveau signe est ajouté dans le code, il faut refaire ce fichier, sinon il s'affiche en carré vide.

## La bombe à désamorcer

Une énorme bombe en acier vue de dessus (dynamite, volets, compte à rebours lisible des deux côtés). Chaque téléphone reçoit une page du mode d'emploi ou une commande de la bombe, jamais les deux pour la même chose : il faut se parler. Neuf épreuves : les fils, le gros bouton, les symboles, les leviers, le code secret, le labyrinthe invisible, la surchauffe (tout le monde secoue), le capteur de vibrations (plus personne ne bouge) et le détonateur (tout le monde lâche en même temps). Cinq bombes de plus en plus dures, une seule explosion permise, un gage à chaque boum. Les erreurs retirent 10 ou 20 secondes.

De 2 à 12 joueurs ; à partir de 7, deux panneaux s'ouvrent à la fois et l'équipe se partage. On peut arriver ou partir en cours de partie : les morceaux sont redistribués. Bouton « Temps » : facile, normal ou difficile.

Fichiers (`bombe/`) : `epreuves.js` (tirage, règles et répartition), `symboles.js` (dessins et couleurs communs), `scene.js` (3D), `ecran.js` (déroulé, relais, textes), `sons.js`, `m.html` et `manette.js` (téléphone). Pour ajouter une épreuve : une classe dans `epreuves.js`, son dessin dans `D` de `scene.js`, sa commande dans `affiche()` de `manette.js`, puis le programme `PROG`. Polices : `bombe/polices/LICENCES.txt`.

## Le DJ fou

Une platine vinyle géante vue de dessus. Chaque téléphone reçoit un ordre secret (33 ordres : le kangourou, la toupie, la statue, le tam-tam, l'astronaute…) à exécuter pile sur les temps de la musique. Chaque joueur a son sillon sur le disque : ses gestes s'y dessinent en direct et chaque geste juste y grave un éclat à sa couleur. À la fin de la manche, les ordres sont dévoilés et le plus précis fait briller toute la piste à sa couleur. Un échauffement puis cinq manches : chacun son ordre, les duos secrets, le DJ change d'avis, tous le même ordre, le grand final (points doublés). De 1 à 12 joueurs, avec des robots pour être au moins trois.

Précision : le téléphone accorde son horloge à celle de l'écran et juge lui-même ses gestes, le retard du réseau ne compte donc pas dans la note. L'échauffement mesure le décalage propre à chacun (enceinte Bluetooth comprise) et le retire. La musique est fabriquée par le jeu (`dj/musique.js`), parce qu'il faut connaître l'instant exact de chaque temps ; si une playlist Spotify reliée au site joue, elle est mise en pause pendant la partie puis relancée. Les ordres et les manches se modifient dans `dj/ordres.js`. La liaison directe est celle de `serveur/direct.js`.

## Karaoké avec YouTube

Les invités scannent le QR code, choisissent une vidéo karaoké et entrent dans la file. L'écran annonce le chanteur, lance la vidéo, puis le public vote ; toutes les 3 chansons (réglable), le moins applaudi a un gage. Chacun son tour : la deuxième chanson d'un invité passe après la première des autres. Une vidéo que YouTube refuse de lire ici est retirée et son chanteur garde sa place. La file et les notes survivent à une page rechargée.

Recherche : sans clé, l'invité cherche dans YouTube et colle le lien. Avec une clé YouTube Data API v3 (bouton « Réglages »), il cherche directement depuis la page, dans la limite de 100 recherches par jour. La clé reste dans le navigateur du PC : c'est l'écran qui interroge YouTube et envoie les résultats aux téléphones. Ne jamais l'écrire dans ce dépôt.

De meilleures versions (28/12), pour ne plus tomber sur un instrumental loin de l'original :

- Tri : avec une clé, les chaînes préférées passent en premier (KaraFun, Sing King, Stingray Karaoke au départ, liste modifiable dans « Réglages »), l'ordre de YouTube est gardé pour le reste, et les chaînes ou vidéos écartées ne sont plus proposées.
- Extrait, facultatif : toucher une version la choisit comme avant ; un petit bouton « Écouter un extrait d'abord » ouvre le lecteur YouTube dans la page pour qui veut vérifier.
- « Mauvaise version » : bouton de l'écran, donc aussi de la télécommande de l'hôte. Il écarte la vidéo en cours pour toutes les soirées et prend la version suivante de la même recherche (sans nouvelle recherche facturée). S'il n'y en a pas, le chanteur garde sa place et choisit autre chose. Une chaîne écartée deux fois passe en fin de liste.
- Version originale (réglage « Proposée / Non » de l'écran) : le téléphone propose « Karaoké » ou « Version originale » (le clip, avec la voix du chanteur). Les paroles viennent de LRCLIB (`karaoke/paroles.js`, sans clé) et s'affichent dans un panneau à droite de la vidéo, jamais dessus. Elles sont minutées pour l'enregistrement du disque : si le clip a une introduction, « Paroles : 1re phrase maintenant », « plus tôt » et « plus tard » les recalent, et le décalage est retenu pour cette vidéo. Sans paroles trouvées, la vidéo passe seule.

La clé YouTube est gardée par navigateur. Un écran sans clé le dit en clair sur l'accueil du karaoké (les invités doivent alors coller un lien). Dans « Les écrans de la soirée », un écran sans clé la demande à un écran de l'hôte qui l'a (`ensemble/ensemble.js`, ordres `cle?` et `cle`, liaison chiffrée avec la clé de l'hôte : jamais vers les invités, jamais dans le dépôt).

Ces choix (chaînes, vidéos écartées, décalages) sont gardés dans le navigateur du PC sous `kr_tri`, à part de la soirée : « Nouvelle soirée » ne les efface pas. Les paroles restent la propriété de leurs auteurs ; elles sont lues à la demande et ne sont pas copiées dans ce dépôt.

Règles de YouTube à respecter en modifiant `karaoke/` : rien par-dessus la vidéo (les réactions restent dans les colonnes de côté), lecture seulement quand elle est visible, publicités laissées telles quelles, page servie en https. Les gages, notes et idées de chansons sont dans `karaoke/listes.js`.

## Le serveur maladroit

Une salle de café vue de dessus. Chaque invité tient son téléphone à plat, écran vers le plafond : c'est son plateau, dessiné au sol à son prénom avec ses verres (champagne, vin, bière, cocktail, menthe à l'eau, café). Les verres subissent ce que subit le téléphone : ils glissent dès qu'on penche ou qu'on donne un à-coup, s'entrechoquent, basculent par-dessus le rebord et se brisent au sol. On marche dans la pièce pour livrer (le téléphone compte les pas et les demi-tours) : chaque livraison paie les verres encore debout, avec un bonus sans casse. Trois services de plus en plus glissants, chacun avec sa façon de marcher (à reculons, en crabe, en canard…), pourboires doublés dans les quinze dernières secondes, puis classement et gage pour le dernier. Tout tourne seul.

Réaction sans retard : les relais MQTT ne servent qu'à présenter le téléphone à l'écran. Les mesures passent ensuite en liaison directe (WebRTC, fichier `serveur/direct.js`), soixante fois par seconde, sans détour par Internet quand le téléphone et le PC sont sur le même Wi-Fi. Un point vert à côté du prénom indique la liaison directe, un point orange le passage par les relais (secours, moins vif). Option `?glisse=1.3` pour des verres plus glissants (ou `0.8` pour plus facile).

## Les chaises musicales

Le seul jeu de chaises musicales du site (`chaises/`) ; les deux anciennes adresses y renvoient. Une place de moins que de joueurs, vue de dessus, en 3D.

- Quatre mondes, dans `mondes.js` : la salle de bal (une trappe avale une chaise), la piscine (un requin croque une bouée), le goûter géant (une fourchette emporte un gâteau), la Lune (une soucoupe aspire une base). Par défaut, la partie passe de l'un à l'autre.
- Dix surprises, dans `jeu.js` (`SURPRISES`) : manège, places invisibles, couleur interdite, deux par place, panne de lumière, places piégées, places qui rétrécissent, places qui s'enfuient, repêchage des éliminés, trône de la finale. Plus les faux stops, une danse par tour et des façons de rejoindre sa place.
- Trois formules : élimination, tous serrés (personne ne sort), gages (la liste vient de `soiree/listes.js`). Trois difficultés.
- Le moteur 3D, les sons et les matières viennent de `aventure/kit.js` et `aventure/matieres.js`.

## Statues néon 3D avec Spotify

On danse sur une piste de dalles de verre lumineuses. Le jeu coupe la musique Spotify : « STATUE ! » avec une pose à prendre, puis un rayon scanner balaie la piste. Dès le niveau 2, il faut filer sur une case verte en 3 secondes ; les cases rouges explosent au passage du rayon. La musique repart toute seule, 5 niveaux de 4 statues, puis nouvelle partie. Le jeu pilote le lecteur Spotify actif (sur le PC ou un téléphone) grâce à l'API officielle : il faut un compte Premium et une clé « Client ID » créée une fois sur developer.spotify.com (le guide est dans la page, Redirect URI : https://kastet26.github.io/canards/statues/). Sans Spotify, le jeu siffle les statues. Le micro (facultatif) fait battre les néons au rythme de la musique.

## Aquarium sous plancher de verre (décor)

Pas un jeu : une ambiance qui tourne toute seule, comme si le sol était une vitre posée sur un bassin tropical. Eau claire avec reflets du soleil qui dansent sur le sable, rochers et coraux, herbiers qui ondulent, bancs de sardines, poissons de récif, poissons-clowns dans leur anémone, un mérou, des bulles qui se collent sous la vitre ; une raie manta et une tortue passent de temps en temps avec leur ombre sur le fond. Bouton « Plein écran et son » (clapotis doux), bouton « Sans cadre » pour enlever les poutres d'acier (lien direct : aquarium/?cadre=0).

## 1, 2, 3 soleil

Un jardin vu de dessus, un tournesol géant au milieu. Chaque invité a une coccinelle à sa couleur, qui part du bord de l'image. Tant que le tournesol dort (il fait nuit, les lucioles brillent, la musique joue), on danse téléphone en main : plus on bouge, plus la coccinelle avance. Une façon de danser est imposée à chaque tour (« comme un pingouin pressé »). Puis « 1… 2… 3… SOLEIL ! » : la fleur s'ouvre, le jour se lève, la musique se tait et plus personne ne bouge. Après une seconde de grâce, le téléphone mesure lui-même s'il bouge encore ; si oui, un rayon de soleil frappe la coccinelle, qui repart du début. Parfois c'est une fausse alerte (« 1… 2… 3… ORTEIL ! »). La partie s'arrête une demi-minute après la première arrivée, ou au bout de trois minutes. Sans capteur de mouvement, un gros bouton à taper remplace la danse.

## Course de petites voitures

Un circuit vu de dessus, un après-midi d'été : bitume, vibreurs, bacs à gravier, tribune pleine de spectateurs. Chaque invité pilote une petite voiture à sa couleur. La voiture accélère toute seule ; on tient son téléphone couché à deux mains et on le tourne comme un volant pour changer de côté sur la piste (posé à plat, on le penche ; sinon deux gros boutons). Flèches jaunes = turbo, flaques d'huile = tête-à-queue, plots = coup de frein, et un tremplin pour sauter. Feux de départ, trois tours, classement au chrono, puis nouvelle course toute seule.

## Ne réveillez pas le dragon

Un dragon dort sur un tas d'or au milieu d'une grotte. Chaque joueur guide une main gantée en penchant doucement son téléphone (un pavé tactile remplace l'inclinaison si besoin). On attrape une pièce, une gemme ou la couronne en restant immobile au-dessus, puis on la ramène à son coffre. Bouger vite fait du bruit : le dragon grogne, puis ouvre l'œil. Celui qui bouge à ce moment-là se fait cracher dessus et retourne au coffre. 2 min 30, classement, puis nouvelle partie toute seule.

## Le ballon qui gonfle

Chaque joueur a un ballon au bord de l'image, devant lui. On secoue son téléphone pour pomper : le ballon grossit et peut éclater à tout moment (il grince juste avant). Le bouton « Je noue ! » met les centimètres à l'abri. Trois manches : normale, ballons fragiles, puis la guêpe qui pique les ballons pas noués (points doublés). Les bougies du gâteau au centre font le chrono. Classement, puis nouvelle partie toute seule.

## Course de canards à secouer

Jeu de groupe pour vidéoprojecteur au sol. L'écran montre une rivière avec des canards en caoutchouc. Chaque invité scanne le QR code avec son téléphone, choisit un prénom et une couleur, puis secoue son téléphone pour faire avancer son canard. Aucun compte ni application à installer.

## Lancer une partie

1. Sur le PC relié au projecteur, ouvrir https://kastet26.github.io/canards/ dans Chrome ou Edge.
2. Cliquer sur « Plein écran et son ». La touche → lance la partie dès que tout le monde est là.
3. Les invités scannent le QR code affiché au sol (ou ouvrent le lien avec le code de la course).
4. Le départ part tout seul 20 secondes après l'arrivée du 2e joueur. Personne n'a besoin de rester à l'ordinateur.

Pendant la course : « STOP » (on ne bouge plus, sinon le canard recule), « TURBO » (on secoue à fond). Le classement s'affiche à l'arrivée, puis une nouvelle course recommence seule.

Si un téléphone ne donne pas accès à ses capteurs, un gros bouton à taper remplace les secousses.

## Fonctionnement

- `index.html` + `ecran.js` : l'écran de course (three.js).
- `m.html` + `manette.js` : la manette du téléphone.
- `relais.js` : liaison entre l'écran et les téléphones par des relais MQTT publics et gratuits (EMQX, HiveMQ, Mosquitto). L'écran se branche sur tous, chaque téléphone sur un seul avec repli automatique.
- Le bouton « Nouveau code » change le code de la course.

Les messages ne contiennent que le prénom choisi, la couleur et l'intensité des secousses.

## Bibliothèques

Voir `lib/LICENCES.txt` (three.js, MQTT.js, qrcode-generator, toutes sous licence MIT) et, pour tout ce qui vient d'autres auteurs, [CREDITS.md](CREDITS.md).

## Jeux pilotés par Spotify

Les pages `statues/`, `blindtest/`, `musique/`, `chaises/`, `soiree/` et `jukebox/` pilotent le lecteur Spotify (pause, lecture, morceau suivant) avec l'API officielle. Il faut un compte Premium et un « Client ID » créé une fois sur developer.spotify.com, avec une seule Redirect URI : `https://kastet26.github.io/canards/statues/`. L'accord de Spotify revient toujours par cette page, qui renvoie ensuite vers le jeu d'où l'on vient. La clé et le jeton restent dans le navigateur et servent à tous les jeux (`lib/spotify.js`). Si aucun appareil n'est actif, le jeu réveille l'application Spotify ouverte (l'ordinateur d'abord).

- **Blind test au sol** (`blindtest/`) : Spotify passe au morceau suivant, quatre réponses (titre ou artiste) s'affichent sur quatre tapis de couleur, compte à rebours, puis le bon tapis s'illumine et la pochette apparaît sur le disque. Les mauvaises réponses viennent de la file d'attente de la playlist.
- **Sol en lave** (`musique/`) : copie du moteur de la page « Jeux au sol », où Spotify remplace la musique du jeu. Il se coupe un peu avant le « Stop ! » pour compenser le délai du réseau, et repart tout seul.
- **Le juke-box des invités** (`jukebox/`) : voir plus bas. C'est le seul qui écrit dans Spotify : il demande en plus le droit de créer des playlists, à accorder une fois (« Autoriser la playlist »).

`lib/voix.js` choisit la voix française la plus naturelle du navigateur (les voix « Natural » de Microsoft Edge sont les meilleures) ; s'il n'y a que des voix robot, les jeux se taisent.

## Jeux de soirée

La page `soiree/` regroupe des jeux sans téléphone et sans arbitre (toile 2D, un univers par jeu). Le texte à lire reste affiché en haut de l'image le temps de la lecture (réglage « Temps de lecture »), avec un rappel retourné en bas. Spotify est facultatif : sans lui, le jeu joue sa propre musique.

- Statues à thème : https://kastet26.github.io/canards/soiree/?jeu=statues
- Le cercle de danse : https://kastet26.github.io/canards/soiree/?jeu=cercle
- Compte à rebours du Nouvel An : https://kastet26.github.io/canards/soiree/?jeu=minuit
- Piste de danse de folie : https://kastet26.github.io/canards/soiree/?jeu=piste
- Patate chaude musicale : https://kastet26.github.io/canards/soiree/?jeu=patate
- Tableaux vivants : https://kastet26.github.io/canards/soiree/?jeu=tableaux
- Défilé tapis rouge : https://kastet26.github.io/canards/soiree/?jeu=defile
- Flèches à danser : https://kastet26.github.io/canards/soiree/?jeu=fleches
- Descente en radeau : https://kastet26.github.io/canards/soiree/?jeu=radeau
- Le juste chiffre : https://kastet26.github.io/canards/soiree/?jeu=chiffre

## Le sol qui lit dans les pensées

`pensees/` : un tour de magie au sol, vu du dessus. Chacun choisit une dalle de pierre gravée d'or, se promène comme il veut, et le Sol (un œil géant sous les dalles) fait tomber les dalles vides une à une avant d'annoncer où tout le monde se trouve. Ni téléphone, ni Spotify, ni arbitre. https://kastet26.github.io/canards/pensees/

- Le tour (`tour.js`) : les dalles forment un damier caché, et chaque pas change de couleur de damier. Le premier compte (pierres ou lettres de SA dalle : pair sur une couleur, impair sur l'autre) met tout le monde sur la même couleur ; ensuite on fait tous le même nombre de pas, ou deux fois un nombre secret (donc un nombre pair). Le Sol sait toujours quelle couleur est vide.
- `TOUR.genere()` tire un tour au hasard et `TOUR.verifie()` le rejoue pour tous les départs et tous les chemins : un tour qui pourrait rater n'est jamais joué. Un joueur qui a mal compté passe sur une dalle voisine, ce qui le remet sur la bonne couleur.
- Rien dans l'aspect d'une dalle ne doit dépendre de sa couleur de damier (pierre, teinte des joyaux, ordre d'arrivée sont tirés au hasard). Les noms des symboles (`SYMB` dans `dalles.js`) font le tour par leur nombre de lettres : huit pairs, huit impairs.
- Manches : pierres précieuses, nombre secret, prédiction scellée sur une carte, puis deux nombres secrets. Réglages gardés dans `pensees_reg`. Le moteur vient de `aventure/kit.js` et `aventure/matieres.js`.

## Le monstre qui dort

`monstre/` : un monstre géant endormi, vu du dessus, qui entend vraiment la pièce par le micro du PC. Ni téléphone, ni Spotify, ni arbitre. https://kastet26.github.io/canards/monstre/

- Déroulé (`jeu.js`) : 4, 6 ou 8 missions tirées parmi 16 (traverser sur la pointe des pieds, en chenille, à reculons…), une chaussette à sauver à chaque fois. Trop de bruit : il ouvre un œil, puis se réveille et il faut lui chanter une berceuse. Finale : tout le monde hurle, il rapetisse et s'enfuit.
- Micro (`micro.js`) : le bruit de fond est mesuré au départ puis suivi ; le jeu ronfle pendant le calibrage pour mesurer ce que le micro reçoit de ses propres sons, et retire toujours cette part. Seule la bande 250 à 6500 Hz compte. Rien n'est enregistré. Sans micro, le monstre ouvre l'œil au hasard.
- Image (`monstre.js`) : fourrure et herbe en mèches instanciées animées dans le shader ; les empreintes du chemin sont peintes dans un masque (`MASQUE`). Le moteur vient de `aventure/kit.js` et `aventure/matieres.js`.

## L'hypnotiseur

Une séance d'hypnose au sol, sans téléphone et sans arbitre (`hypno/`) : https://kastet26.github.io/canards/hypno/

- Trois actes qui s'enchaînent seuls, puis une nouvelle séance avec d'autres tours (7, 9 ou 11 minutes). Acte I, l'équilibre : spirale, puits sans fond, sol qui respire, fil d'or, manège, roues immobiles, anneaux vivants. Acte II, les yeux : sept illusions d'optique classiques ; on vote avec ses pieds, la preuve s'anime, les trompés font un gage. Acte III, la grande transe : quand la spirale tourne on obéit, quand elle se fige, statue.
- Le jeu ne voit pas les joueurs : chacun se juge. La réponse des illusions change d'une fois à l'autre (égales, ou vraiment différentes), pour qu'on ne puisse pas répondre « pareil » à tous les coups.
- `gl.js` : une scène = un shader WebGL 2 plein cadre (marbre, puits, spirale et œil, carte d'ivoire). `jeu.js` : la file des phases, les textes, la montre du cartel, le son (gamme de Shepard, boîte à musique), tout fabriqué sur place.
- Rien ne clignote : chaque mouvement reste sous 1,5 alternance par seconde en un point, les fondus sont lents, et le réglage « Illusions : douces » baisse le contraste et la vitesse.
- Réglage « Forme de l'image au sol : carrée » si l'image projetée est carrée alors que l'écran est large : les ronds restent ronds et les textes ne sont pas écrasés.
- Polices Limelight et Abril Fatface (OFL) dans `hypno/polices/`.

## Le flipper géant

Un jeu d'esquive au sol, sans téléphone et sans arbitre (`flipper/`) : https://kastet26.github.io/canards/flipper/

- Les joueurs sont dans le flipper. Une seule règle : touché par la bille ou par un piège, on sort de la table jusqu'à la bille suivante ; encore sur la table quand la bille est perdue, on marque 1 point. Le jeu ne voit pas les joueurs, chacun se juge.
- Six billes, environ cinq minutes : la bille d'acier, les champignons (cercles rouges), les gants de boxe à ressort (rangées rouges), les grandes battes (on saute, à l'aller et au retour), le multibille, puis la bille monstre jusqu'au jackpot. En surprise, « TILT ! » : la machine s'éteint et plus personne ne bouge. À la fin, un gage (réglable), puis une nouvelle partie démarre seule.
- La physique est calculée une à deux secondes en avance (`SIM.av`) : les lampes et le ruban de lumière montrent le vrai chemin de la bille, rebonds compris. À chaque rebond actif, la bille vise les endroits où elle n'est pas passée depuis longtemps (`vise`, carte `FROID`) : aucun coin n'est sûr. L'aimant du centre l'attrape avant chaque piège, puis la relâche dans une direction tirée à la roulette.
- Réglages : niveau de départ, vitesse, durée de chaque bille, forme de l'image (comme l'écran ou carrée), gage, temps de lecture, rappel retourné, musique, bruitages. Flèche droite : la suite ; flèche gauche : la bille d'avant.
- `table.js` : la table (plateau peint, lampes, bille qui reflète vraiment le plateau, champignons, battes, gants, aimant). `jeu.js` : physique, meneur de jeu, textes, musique et bruitages fabriqués sur place. S'appuie sur `aventure/kit.js` et `aventure/matieres.js`. Banc d'essai dans `outils/`.

## Le casse du siècle

Un cambriolage de musée au sol, sans téléphone et sans arbitre (`casse/`) : https://kastet26.github.io/canards/casse/

- Une seule règle : dans l'ombre on avance, dans la lumière on fait la statue de la salle. Celui qui bouge dans la lumière repart du mur d'où il vient ; les autres crient « Repéré ! ». Le jeu ne voit pas les joueurs, chacun se juge.
- Cinq salles (trois en partie courte), un trésor et une surveillance par salle : ronde du gardien dans le grand hall, projecteurs du plafond dans la galerie, œil tournant en Égypte, caméras dans la salle du trône, tout à la fois dans la chambre forte. Dans chaque salle : aller dans l'ombre, le trésor part dans le sac, retour avant que le gardien allume. Au diamant, l'alarme se déclenche et il faut fuir.
- Des surprises : éclair d'orage (tous statues), panne de courant (on fonce), demi-tour du gardien. À la fin, le journal du matin, un gage voté par le groupe (réglable), puis une nouvelle partie démarre seule.
- La traversée se fait dans le grand côté de l'image (de gauche à droite sur une image large, de bas en haut sur une image carrée ; réglable). Les deux cases en pointillé sont des abris.
- Réglage « Forme de l'image au sol : carrée » si l'image projetée est carrée alors que l'écran est large : le musée et les textes sont dessinés pour un carré, les ronds restent ronds.
- `musee.js` : salles, mobilier, trésors, gardien et lumières (de vrais projecteurs three.js avec ombres portées). `jeu.js` : déroulé, statues à imiter, textes, musique et bruitages fabriqués sur place. S'appuie sur `aventure/kit.js` et `aventure/matieres.js`.

## Pierre, feuille, ciseaux géant

`chifoumi/` : pierre, feuille, ciseaux contre le sol, sur un bureau géant vu du dessus. Ni téléphone, ni Spotify, ni arbitre. https://kastet26.github.io/canards/chifoumi/

- Trois tapis (pierre, feuille, ciseaux). Pendant le compte à rebours chacun se place sur le sien ; à « Pierre… Feuille… Ciseaux ! », l'objet du sol tombe sur chaque tapis et le duel s'y joue : la pierre casse les ciseaux, les ciseaux coupent la feuille, la feuille enveloppe la pierre. Une étiquette (gagné, égalité, perdu) claque sur chaque tapis.
- Le jeu ne voit pas les joueurs et ne sait jamais combien il en reste : le nombre de manches est fixé par le réglage « Joueurs » (3 à 6), la règle « plus personne en piste ? tout le monde revient » garantit qu'il reste quelqu'un pour la finale, et face au boss chacun compte ses trois vies sur ses doigts (cinq coups, dont deux « doubles » où un seul tapis est sûr).
- Coups tordus du sol (`ANNONCES` dans `jeu.js`) : il bluffe, il inverse les règles, les tapis déménagent, et la dernière manche est sans pitié. Formule « Gages » : personne ne sort, les perdants font un gage de `soiree/listes.js`.
- Tout est dans `jeu.js` (matières, objets, décor, déroulé, musique). Le moteur vient de `aventure/kit.js` et `aventure/matieres.js`, les textes de `aventure/style.css` et `chaises/style.css`. Réglages gardés dans `chifoumi_reg`.

## Tu préfères ?

Le jeu des dilemmes absurdes, au sol, sans téléphone et sans arbitre (`preferes/`) : https://kastet26.github.io/canards/preferes/

- L'image est un sol peint en deux moitiés, corail et bleue, vu du dessus. À chaque dilemme, tout le monde se met sur la ligne du milieu, lit les deux côtés, puis le sol se fend et s'écarte d'un cran par seconde au-dessus du vide : chacun file dans son camp avant « Stop ».
- Le jeu ne voit pas les joueurs : on se compte soi-même. La roue du médaillon décide du sort du plus petit camp (plaidoirie, gage, grâce, retournement, gage général) ; en cas d'égalité, sa flèche montre un côté.
- Cinq sortes de manches : classique, « pour de vrai » (chaque camp fait ce qu'il a choisi), choix mystère (un côté caché), rafale (cinq dilemmes de 5 secondes) et dilemme final, où le plus petit camp gagne. Une partie fait 8, 12 ou 16 dilemmes, puis une autre démarre seule avec des dilemmes neufs.
- `listes.js` : les 142 dilemmes (dont 32 « entre adultes » et 14 de fêtes de fin d'année), les défis « pour de vrai », les choix mystère, les rafales, les 48 gages et les plaidoiries. C'est le fichier à modifier pour changer les textes ; chaque texte porte le nom de son pictogramme (dossier `ico/`).
- `decor.js` : la scène three.js (plateaux, parois de roche, champs et nuages en contrebas, médaillon, textes peints sur le sol, à l'endroit en haut et retournés en bas). `jeu.js` : le déroulé, les panneaux, la roue, les réglages. `sons.js` : musique et bruitages fabriqués sur place, sans voix.
- Réglages dans la page : public, durée, temps pour choisir, temps de lecture, dilemmes de fêtes, texte retourné pour ceux d'en face, musique, bruitages (gardés dans `preferes_reg`).
- Pictogrammes Fluent Emoji de Microsoft (licence MIT) dans `preferes/ico/` ; polices Anton et Barlow Condensed (OFL) dans `preferes/polices/`.

## La voyante

Une table de tarot géante vue du dessus, sans téléphone et sans arbitre (`voyante/`) : https://kastet26.github.io/canards/voyante/

- De 2 à 10 cartes sur une nappe de velours brodée d'or (réglage « Nombre de cartes » = nombre de joueurs). À chaque tirage, les cartes sont distribuées face cachée, chacun pose un pied sur la sienne, puis Madame Irma les retourne une à une : la prédiction s'affiche dans le grand panneau du haut, avec un rappel retourné en bas pour ceux d'en face.
- Une carte rouge est une prophétie. Son médaillon reste en orbite autour de la boule de cristal, puis elle s'accomplit plus tard dans le jeu : tonnerre, la carte revient en grand, et la personne qui l'avait tirée (ou toute la table) a quelques secondes pour jouer la scène (couronne, comète, chat noir, pluie d'or, boule à facettes, montgolfière, baiser, gloire, coup de foudre, vague, éclipse, tempête).
- Une séance fait 2, 3 ou 4 tirages (ce soir, ton secret, ton pouvoir, l'année qui vient), se termine par la carte « La Bonne Étoile » pour toute la table, puis recommence seule après une pause. Le jeu ne voit pas les joueurs : rien à valider, personne à l'ordinateur. Environ 9 minutes à six en séance normale.
- `textes.js` : les 100 prédictions (25 par thème, une par arcane), les 12 prophéties et les mots de la fin. C'est le fichier à modifier pour changer les textes ; tout y est bienveillant.
- `arcanes.js` : les 37 cartes, dessinées par le code (aucune image chargée). `decor.js` : nappe, bougies, boule de cristal. `effets.js` : la scène de chaque prophétie. `sons.js` : musique et bruitages fabriqués sur place, sans voix. `jeu.js` : la mise en page, le déroulé, les réglages.
- Réglages dans la page : nombre de cartes, séance courte, normale ou longue, temps de lecture, forme de l'image au sol, rappel retourné, musique, bruitages (gardés dans `voyante_reg`). « Forme de l'image au sol : carrée » si l'image projetée est carrée alors que l'écran est large : la table est composée pour un carré, les cartes et les ronds gardent leurs proportions. Les prédictions déjà vues ne reviennent pas tant que la liste n'est pas épuisée.
- Polices Cinzel, Cinzel Decorative et Lora (OFL) dans `voyante/polices/`.

## Ombres chinoises

Un théâtre d'ombres géant à projeter au sol, sans téléphone et sans arbitre (`ombres/`) : https://kastet26.github.io/canards/ombres/

- Un écran de papier de riz éclairé par-derrière, dans un cadre de bois. Une ombre arrive (une marionnette de théâtre d'ombres) : tout le groupe doit se glisser dedans avant le gong. Deux bâtons d'encens brûlent de chaque côté pour compter le temps, un bloc de bois presse le pas, les cinq dernières secondes s'affichent.
- Le jeu ne voit personne. Au gong, « Plus un geste ! », puis la lumière revient : l'ombre pâlit, il n'en reste que le contour à l'encre, et ce sont les joueurs qui voient qui dépasse du trait. Qui est pris joue l'ombre suivante avec un gage (à cloche-pied, en canard, en robot : 22 gages, chacun avec son pantin dessiné). À la fin, un grand gage pour qui a le plus traîné dans la lumière.
- Quatre actes : les ombres sages (immobiles : lune, éventail, théière, pagode, lotus, chat), les ombres vivantes (carpes qui tournent, papillon, crabe, tortue, moulin, yin et yang), les ombres farceuses (grenouille, lune qui maigrit, poisson-globe, tangram, lanternes qui s'envolent, sablier), puis le grand dragon qui court après sa perle. Salut final, entracte de 12 secondes, et le théâtre recommence seul avec d'autres ombres. Environ 7 minutes en spectacle normal.
- Chaque ombre est taillée en mètres carrés pour le nombre de joueurs réglé, en comptant une image d'environ 2,50 m de large (`L.ppm` dans `jeu.js`, surface par joueur `a` de chaque tableau). Sur une image large et peu haute, une ombre trop petite pour le groupe est doublée ou triplée (« ombres jumelles »). Réglage « Ombres » : larges, normales ou étroites (surface et temps).
- `textes.js` : les consignes, les gages et tous les mots du jeu, c'est le fichier à modifier. `formes.js` : les silhouettes, le dragon, le tangram et les pantins, dessinés par le code (aucune image chargée). `tableaux.js` : la vie de chaque ombre (taille, durée, mouvements). `decor.js` : le papier, la lampe, l'encens et le calcul des ombres (cœur net, pénombre, contour). `sons.js` : cithare et percussions fabriquées sur place, sans voix. `jeu.js` : la mise en page, le déroulé, les réglages.
- Réglages dans la page : niveau de départ (acte), nombre de joueurs, spectacle court, normal ou long (2, 3 ou 4 ombres par acte), ombres, gages, temps de lecture, forme de l'image au sol, rappel retourné, musique, bruitages (gardés dans `ombres_reg`). Touche → : passer l'étape en cours ; ← : revenir à l'acte précédent ; Échap : la fiche.
- Polices Shippori Mincho B1 et Ma Shan Zheng (OFL) dans `ombres/polices/`. Jeu au sol seulement : il n'est pas proposé en mode « au mur / télé ».

## Saute-carrés

Deux lignes de six carrés projetées au sol, et rien d'autre (`carres/`) : https://kastet26.github.io/canards/carres/

- Demande de Geoffrey du 1er janvier 2027 : « juste la projection », sans musique, sans baskets, sans texte. Les danseurs mettent leur musique et sautent en rythme de carré en carré, à plusieurs.
- Réglages (gardés dans `carres_reg3`) : lignes en travers de l'image ou dans sa longueur, cases rectangulaires ou carrées, tracées, pleines ou en couleurs, forme de l'image. Échap : la fiche.

## Jeux d'aventure

La page `aventure/` regroupe des jeux 3D vus du dessus, sans téléphone ni Spotify : on saute, on casse, on esquive en rythme. `kit.js` est le moteur commun (cadrage, défilement calé sur la musique, niveaux, textes, particules, sons), `matieres.js` fabrique les matières ; un fichier par jeu.

- Parcours ninja : https://kastet26.github.io/canards/aventure/?jeu=ninja (remplace l'ancien `musique/?jeu=ninja`, retiré)
- Saute-flaques : https://kastet26.github.io/canards/aventure/?jeu=flaques
- La banquise : https://kastet26.github.io/canards/aventure/?jeu=banquise
- Le sol fragile : https://kastet26.github.io/canards/aventure/?jeu=fragile (1 à 6 joueurs ; réglage « La cassure arrive » pour la caler sur l’atterrissage)
- Écrase-fruits : https://kastet26.github.io/canards/aventure/?jeu=fruits
- Tempête à bord : https://kastet26.github.io/canards/aventure/?jeu=tempete
- Pop-corn géant : https://kastet26.github.io/canards/aventure/?jeu=popcorn

Pour ajouter un jeu : un fichier qui appelle `jeu('cle',{…})` avec ses niveaux et ses motifs, la balise `<script>` dans `aventure/index.html`, une vignette 480 × 270 dans `aventure/vignette/` et une carte dans `menu.html`.

## Régler l'image au sol

`lib/image-sol.js` redresse la page entière (quatre coins, taille, largeur, hauteur, rotation, demi-tour). Le réglage est gardé dans le navigateur et vaut pour toutes les pages du site. On l'ouvre depuis le menu, avec le bouton « Régler l'image » d'un jeu, ou avec la touche I.

Pour un nouveau jeu : charger `../lib/image-sol.js` dans le `<head>` et ajouter un `<button type="button" data-image-sol>Régler l'image</button>`. Rien d'autre à faire tant que le jeu se dessine selon `innerWidth` et `innerHeight`.

## Image au mur ou sur une télé

À l'accueil (`menu.html`), le choix « Image au sol » ou « Image au mur ou sur une télé » vaut pour tout le site. Il est gardé dans le navigateur (`localStorage`, clé `geogame_ecran`) et peut être forcé par l'adresse avec `?ecran=mur` ou `?ecran=sol`.

- `lib/image-sol.js` expose `window.ECRAN` (`ECRAN.mur`, `ECRAN.sol`, `ECRAN.lieu`, `ECRAN.choisit('mur')`) et pose `data-ecran` sur `<html>`. Le réglage des quatre coins a sa propre mémoire au mur (`image_mur`), utile pour un projecteur mural ; sur une télé il n'y a rien à régler.
- Au mur, tout le monde regarde dans le même sens : plus de texte ni de QR code retourné, un seul bandeau en haut de l'écran, étiquettes des joueurs droites, consignes qui ne parlent plus du sol. Chaque jeu lit `ECRAN.mur`.
- Dans une page d'écran, un élément `data-mur="…"` prend ce texte au mur, et le bouton `data-image-sol` devient « Régler l'image au mur ».
- Les téléphones apprennent le mode par le QR code : `paramsManette(r)` de `relais.js` ajoute `ecran=mur` au lien, et la manette lit `AU_MUR` (ses éléments `data-mur` changent de texte aussi).
- Jeux adaptés : les quinze jeux à téléphones, le Blind test (on répond en levant 1 à 4 doigts), L'hypnotiseur (sans les épreuves où l'on marche sur l'image, vote à gauche ou à droite de la pièce), Tu préfères ? et neuf jeux de soirée (tous sauf Le juste chiffre). À l'accueil, leur liste est `AU_MUR` dans le script de `menu.html` : les autres jeux se jouent debout sur l'image et ne sont proposés qu'au sol.
- Nouveau jeu : lire `const MUR=!!(window.ECRAN&&ECRAN.mur)`, ne rien dessiner à l'envers quand `MUR` est vrai, puis l'inscrire dans `AU_MUR`.
- Dans l'autre sens, « Image au sol » ne montre plus les jeux à téléphones (karaoké, DJ fou, quiz, enquêtes…) : on les suit sur un écran, téléphone en main, pas debout sur l'image. Une note le dit et un bouton les affiche (il passe en mode mur). Les applis « Toute la soirée » restent dans les deux modes. Un jeu à téléphones qui se joue vraiment sur l'image s'inscrit dans `AU_SOL_AUSSI` (pour l'instant : Le fantôme de la maison, dont l'image au sol est une pièce de plus) ; la télécommande des écrans de la soirée lit les deux listes (`REGIE.catalogue()`, champs `mur` et `sol`).

## L'imposteur

Un bal masqué vu de dessus (`imposteur/`). Chaque invité choisit un masque vénitien, posé au sol à son prénom. À chaque manche, tous les téléphones reçoivent le même mot secret, sauf celui de l'imposteur, qui n'a que le thème ou, une manche sur deux environ, un mot voisin sans le savoir. Une épreuve fait parler le mot (un seul mot, la phrase à finir, le mime, le bruitage, la démarche, la photo de groupe), puis on débat et on vote sur les téléphones : les cachets de cire tombent sur le masque accusé, qui se retourne au centre. Bon vote 2 points, imposteur en liberté 3 points, et l'imposteur démasqué qui retrouve le mot parmi six en sauve 2. Gage pour le dernier.

Tout tourne seul, de 3 à 12 joueurs : départ quand tout le monde est prêt ou au bout du compte à rebours, joueur absent passé, égalité gérée, nouvelle partie automatique. Le mot et le nom de l'imposteur ne passent jamais par le message commun : chaque téléphone reçoit son secret sur son propre canal, et la carte ne se retourne que tant que le doigt appuie.

- `listes.js` : les 303 mots (10 thèmes, par familles de mots proches), les épreuves, les débuts de phrase et les gages.
- `scene.js` : le décor et les masques, modelés par le code. `masques/` : leurs portraits pour les téléphones (à refaire avec l'outil `vig.mjs` si on retouche les masques).
- Réglages dans la page : nombre de manches, genre d'épreuves, imposteur avec ou sans mot voisin, temps, musique.

## Meurtre au manoir

Une enquête à jouer debout autour de l'image (`manoir/`), de 4 à 12 joueurs, environ un quart d'heure. Le sol montre un manoir vu de dessus, la nuit, pendant l'orage. Chaque téléphone reçoit un des douze suspects, avec sa soirée (où il était, sa main, son odeur, ses chaussures, sa boisson), un petit secret honteux et des souvenirs sur les autres. L'un d'eux est l'assassin : lui seul a le droit de mentir.

Déroulé, sans personne à l'ordinateur : le meurtre, la lecture des fiches, puis quatre indices qui s'allument un à un dans les pièces. Entre deux indices : chacun annonce où il était (acte 1), tête-à-tête à deux dans une pièce du plan (acte 2), un suspect choisi par vote passe sous la lampe au centre du hall (acte 3), grand débat (acte 4), vote secret, révélation, mobile, secrets de chacun et peine. Chaque moment a sa durée, et les joueurs peuvent passer à la suite depuis leur téléphone. À moins de 4, des suspects muets joués par le manoir complètent la table et leurs dépositions arrivent dans le carnet. Ceux qui arrivent en cours de partie votent comme inspecteurs.

Chaque enquête est tirée au sort et vérifiée : une seule personne correspond aux quatre indices, et de vrais témoins savent quelque chose sur l'assassin. L'assassin est donc démasqué par déduction (il nie un souvenir vrai, ou donne un alibi dans une pièce où quelqu'un se trouvait), pas au hasard.

- `affaire.js` : les suspects, leurs mobiles et secrets, les indices, les victimes, les armes, les peines, et la fabrique d'enquêtes. C'est le fichier à modifier pour changer les textes.
- `ecran.js` (le sol), `m.html` et `manette.js` (le téléphone), `sons.js` (pluie, tonnerre, orgue et jazz fabriqués par le jeu).
- `img/` : le manoir éclairé et de nuit, les douze portraits et les pièces à conviction, calculés en 3D avec Blender. Les scripts qui les fabriquent sont dans `outils/`.
- Boutons de l'écran : rythme (rapide, normal, tranquille), arrêter la partie, nouveau code, régler l'image.

## Vaisseau en détresse

Un jeu coopératif où tout le monde crie (`vaisseau/`), de 2 à 12 joueurs (seul, on peut s'entraîner), 5 à 10 minutes. Le sol montre un vaisseau vu de dessus qui traverse cinq secteurs : ceinture d'astéroïdes, nuage de comètes, repaire des pirates, champ de mines, étoile en colère. Chaque téléphone devient un poste du vaisseau (machines, boucliers, pilotage, radar, armement, survie, radio, cuisine, infirmerie, soute, labo, buanderie) avec ses propres commandes.

Chaque joueur a toujours un ordre à faire exécuter, mais la commande est presque toujours sur le téléphone d'un autre : il faut donc le crier. Chaque ordre est une menace qui fonce sur le vaisseau, cerclée de la couleur de celui qui doit crier, avec son prénom. Exécuté à temps, une tourelle la pulvérise et l'anneau du saut se remplit ; trop tard, elle frappe la coque. Quand l'anneau est plein, tout le monde tient son levier en même temps et le vaisseau saute dans le secteur suivant (la coque est un peu réparée).

Trois alertes interrompent la partie et se jouent tous ensemble, téléphone en main : pluie de météores (secouer pour charger le bouclier), patrouille pirate (ne plus bouger du tout), éruption solaire (retourner l'écran vers le sol). Coque à zéro : le vaisseau explose et l'équipage reçoit un gage.

Sans personne à l'ordinateur : départ 25 secondes après le deuxième joueur ou dès que tous ont touché « Prêt », un retardataire reçoit un poste tout de suite, les commandes d'un joueur parti disparaissent, et une nouvelle mission repart seule après le bilan.

- `postes.js` : les douze postes, leurs commandes et les phrases à crier, les secteurs, les gages. C'est le fichier à modifier pour changer les textes.
- `ecran.js` (déroulé, relais, affichage), `scene.js` (le décor en 3D), `sons.js` (sons fabriqués par le jeu), `m.html` et `manette.js` (le téléphone).
- `img/` : le vaisseau, le vaisseau pirate et les planètes, calculés en 3D avec Blender ; les scripts qui les fabriquent sont dans `outils/` (`vaisseau.py`, `pirate.py`, `planetes.py`, `nebuleuse.py`), avec les bancs de test (`cap.mjs`, `tel.mjs`, `dep.mjs`).
- Boutons de l'écran : plein écran et son, rythme (tranquille, normal, infernal), nouveau code, régler l'image.

## Le grand braquage

Jeu coopératif à téléphones (1 à 12 joueurs, 6 à 8 minutes, personne à l'ordinateur). Une chambre forte vue de dessus, enterrée sous quatre portes blindées. Chaque téléphone reçoit un talent tiré au sort et son outil :

- Doigts de fée crochète (toucher quand la goupille passe dans le trait doré) ;
- le Pirate tape un code dont les chiffres sont éparpillés sur les téléphones des autres ;
- l'Anguille descend entre les lasers (téléphone à plat, garder la bille dans le cercle) ;
- Gros Bras pompe le vérin (secouer, garder l'aiguille dans le vert) ;
- la Perceuse perce le blindage (appuyer, relâcher avant la surchauffe) ;
- l'Oreille cherche la combinaison (molette, les indices sont chez les autres) ;
- l'Œil, le guetteur (à partir de trois joueurs, deux à partir de huit), est le seul à voir la caméra de surveillance et tient le brouilleur.

Une porte ne s'ouvre que si tout le monde tient son verrou au même instant pendant une seconde. Toucher à son verrou sous le faisceau de la caméra : repéré, 8 secondes de moins. Outil raté : 5 secondes de moins. Un verrou prêt se resserre au bout d'un moment à partir de la deuxième porte. Au bout, la salle de l'or : on tapote pour remplir son sac (liasses, puis lingots, puis diamants), et il faut repartir tous ensemble (« On file ! ») avant la police, que seul le guetteur voit approcher. Si la police arrive, tout est perdu et les fautifs ont un gage.

Tout s'enchaîne seul : départ 25 secondes après le deuxième téléphone, talents redistribués à chaque casse, arrivées et départs en cours de partie. Bouton « Niveau » (facile, normal, difficile) sur l'écran.

Fichiers (`braquage/`) : `commun.js` (talents, pictogrammes, réglages de chaque porte : `REGLAGE`), `scene.js` (3D : étages, portes, salle de l'or, boîtiers), `ecran.js` (déroulé, relais, textes, gages), `sons.js`, `m.html` et `manette.js` (téléphone : les sept outils dans `OUTILS`). Liaison directe WebRTC reprise de `serveur/direct.js`, relais MQTT en secours. Polices : `braquage/polices/LICENCES.txt`.

## Les urgences

Jeu coopératif à téléphones (`urgences/`), de 1 à 12 joueurs, 8 à 12 minutes, personne à l'ordinateur. L'image montre un patient géant passé au scanner, en radiographie, sous un moniteur cardiaque. Ses maux sont des expressions prises au pied de la lettre : un chat dans la gorge, des fourmis dans les jambes, une araignée au plafond, l'estomac dans les talons… (29 maux, 69 instruments).

À chaque patient, un joueur est le chirurgien (deux à partir de 6 joueurs, trois à partir de 10) et les autres sont ses assistants, avec chacun un plateau d'instruments sur son téléphone. Le téléphone du chirurgien lui montre l'instrument qu'il lui faut : il le crie, celui qui l'a sur son plateau le touche pour le passer, puis le chirurgien fait son geste du doigt (suivre des pointillés, toucher une cible, frotter). Trois instruments par mal. Le cœur du patient faiblit à chaque seconde, et bien plus à chaque mauvais instrument tendu. Si personne ne trouve, l'écran finit par dire chez qui est l'instrument.

Une garde compte quatre patients, et le chirurgien change à chaque fois. À partir du deuxième, une complication tirée au sort : patient enrhumé (à chaque éternuement les instruments changent de plateau), lunettes embuées (le chirurgien ne voit que le dessin, les assistants que les noms), ordonnance illisible (une écriture de médecin à déchiffrer), extinction de voix (le chirurgien mime). Le patient peut aussi se réveiller : il faut le bercer tous ensemble en balançant doucement les téléphones. Cœur à zéro : arrêt cardiaque, on charge le défibrillateur en secouant les téléphones, puis tout le monde touche « Choc » au même instant. Deux chocs ratés de suite, le patient est perdu et l'équipe a un gage.

Tout s'enchaîne seul : départ 25 secondes après le deuxième téléphone (ou dès que tous ont touché « Prêt »), arrivées et départs en cours de partie, nouvelle garde toute seule. Le jeu se joue image au sol comme au mur ou sur une télé (rien n'est alors écrit à l'envers). Boutons de l'écran : plein écran et son, rythme (tranquille, normal, infernal), nouveau code, régler l'image.

Fichiers (`urgences/`) : `donnees.js` (instruments, maux, patients, complications, gages : le fichier des textes), `corps.js` (la radiographie du patient, dessinée par le programme), `icones.js` (pictogrammes), `ecran.js` (déroulé, relais, affichage ; réglages en tête : `USURE`, `GAIN_PAS`, `COUT_FAUX`, `TOL`…), `sons.js` (moniteur, défibrillateur, berceuse, fabriqués par le jeu), `m.html` et `manette.js` (le téléphone), `outils/` (`icones.mjs` refabrique les pictogrammes ; bancs de test : `cap.mjs` pour les captures de l'écran, `tel.mjs` pour une garde entière avec de vraies pages de téléphone et des robots, `dep.mjs` pour les arrivées et départs, `endurance.mjs` pour des gardes à toute vitesse). Pictogrammes de game-icons.net (Lorc, Delapouite et contributeurs, CC BY 3.0) et polices sous licence libre : voir `urgences/LICENCES.txt`.

## La bataille de châteaux

Jeu à téléphones pour deux équipes (`chateaux/`), de 1 à 12 joueurs, 5 à 8 minutes, personne à l'ordinateur, pensé pour la télé. Les Lions à gauche, les Loups à droite, une rivière au milieu. Chaque téléphone est une catapulte : on tire en arrière n'importe où sur l'image (la distance donne la force, la direction donne l'angle), l'écran montre le début de la trajectoire, on lâche, puis on tourne la manivelle pour réarmer. Le dernier tir reste marqué, sur le téléphone comme à l'écran, pour se corriger.

Les murailles sont faites de vraies pierres (274 à 365 par château) : chacune a sa solidité, se fend, puis se descelle, et ce qu'elle portait tombe avec elle. La jauge d'un camp suit la partie la plus abîmée de son donjon ; à zéro, le donjon s'effondre et la couronne tombe. Trois manches au plus : midi sans vent, soir d'automne avec un vent qui tourne, nuit d'hiver avec boulets enflammés et barils de poudre sur les remparts. Passé 70 secondes, les murs se fragilisent de plus en plus, une manche ne s'éternise donc pas. Un tir sur trois est spécial : baril de poudre, grappe de pierres, meule qui rebondit, ruche (les abeilles envahissent les téléphones d'en face, il faut les chasser du doigt). Une catapulte touchée se répare en tapant vite. Les perdants ont un gage.

Tout s'enchaîne seul : on s'entraîne sur le château d'en face dès qu'on est entré, départ 25 secondes après le deuxième téléphone (40 secondes si l'on est seul) ou dès que quelqu'un touche « On commence », des robots comblent le camp le moins nombreux, arrivées et départs en cours de partie, nouvelle bataille toute seule. Boutons de l'écran : plein écran et son, manche de départ, nouveau code, régler l'image. Flèche droite : la suite ; flèche gauche : retour à l'accueil du jeu.

Fichiers (`chateaux/`) : `commun.js` (règles partagées : manches, plans des châteaux, munitions, balistique, `DUREE`, `resistance`), `physique.js` (pierres, appuis, écroulement, tirs ; moteur Rapier dans `rapier/`), `scene.js` (rendu three.js : châteaux en temps réel devant un paysage calculé d'avance, même caméra), `ecran.js` (déroulé, relais, affichage), `sons.js`, `gages.js` (gages et titres), `icones.js`, `m.html` et `manette.js` (le téléphone), `outils/` (`paysage.py` et `objets.py` pour Blender, `textures.py`, `fonds_tel.py`, `icones.mjs` ; bancs : `duel.cjs` pour la solidité sans image, `cap.mjs` pour les captures, `tel.mjs` pour une bataille avec de vraies pages de téléphone et des automates). Rapier (Apache 2.0), pictogrammes de game-icons.net (CC BY 3.0) et polices libres : voir `chateaux/LICENCES.txt`.

## Le tueur de la ville

Enquête en équipe avec les téléphones (`tueur/`), de 1 à 12 joueurs, 10 à 15 minutes, personne à l'ordinateur. L'image montre Brumont la nuit, vue du ciel : le fleuve, la gare, la cathédrale, le port, la fête foraine… et seize bâtiments abandonnés, numérotés en rouge. Le tueur que les journaux appellent « le Corbeau » téléphone au commissariat : à minuit, il frappera de nouveau. Il se cache dans l'un des seize bâtiments, et l'horloge court de 21 h à minuit.

Chaque téléphone suit une piste, et personne n'a tout : il faut se parler.

- L'écoute : à chaque appel du Corbeau (quatre dans la soirée), garder le doigt appuyé pour le localiser. Un anneau de couleur apparaît sur la carte autour d'une antenne : la cachette est dedans. Puis isoler le bruit de fond de l'appel (cloches, train, corne de brume, manège, ambulance, usine) : un halo doré s'allume autour de l'endroit d'où il vient. Le deuxième appel est une énigme sur l'ancien métier du bâtiment.
- Les caméras : sept caméras filment les passages entre les six quartiers. Il faut retrouver la camionnette grise du Corbeau parmi les autres véhicules (avec ou sans échelle sur le toit, un ou deux phares allumés) et épingler ses passages : ils s'affichent sur la carte, et le dernier dit dans quel quartier elle est restée.
- Les témoins : six témoins arrivent au fil de la soirée. Ils décrivent la camionnette, la couleur des volets, la porte, et les quartiers où il ne se cache pas.
- Les archives : les fiches des seize bâtiments (ancien usage, volets, porte), le fichier des véhicules volés et les relevés du service des eaux.

Quand l'équipe est sûre, n'importe qui propose l'assaut sur un bâtiment et tout le monde vote sur son téléphone. Il y a trois équipes d'assaut : une mauvaise porte coûte 25 minutes, et le Corbeau rappelle pour se moquer. Bonne porte avant minuit : gagné, avec un grade selon l'heure. Minuit, ou plus d'équipe : perdu, et le Corbeau donne un gage collectif. À un seul joueur, le téléphone a les quatre pistes ; à deux ou trois, on en tient deux ; à partir de cinq, les pistes sont partagées entre plusieurs téléphones.

Chaque partie est tirée au sort (cachette, anneaux, bruits, trajet de la camionnette, façades, témoins) et vérifiée : tous les indices réunis ne laissent qu'un seul bâtiment, et on ne peut pas être sûr avant le troisième appel. Tout s'enchaîne seul : départ dès que tout le monde a touché « Prêt », arrivées et départs en cours de partie (les pistes sont redistribuées), nouvelle enquête toute seule. Le jeu se joue image au sol comme au mur ou sur une télé (rien n'est alors écrit à l'envers). Boutons de l'écran : plein écran (qui lance aussi le son), durée (8, 10 ou 13 minutes), arrêter l'enquête, nouveau code, régler l'image.

Fichiers (`tueur/`) : `donnees.js` (pistes, quartiers, témoins, appels du Corbeau, énigmes, gages : le fichier des textes), `ville.js` (le plan de la ville et son dessin), `affaire.js` (le tirage d'une affaire et ce que reçoit chaque téléphone), `ecran.js` (déroulé, relais, affichage ; réglages en tête : `DUREES`, `T_VOTE`, `T_TRACE`, `T_LABO`, `T_SON`), `sons.js` (sonnerie, voix trafiquée, bruits de fond, sirènes : tout est fabriqué par le jeu), `m.html` et `manette.js` (le téléphone), `outils/` (bancs de test : `tirage.cjs` vérifie des milliers d'affaires, `cap.mjs` fait les captures de l'écran, `tel.mjs` joue une enquête entière avec de vraies pages de téléphone et des robots, `videos.mjs` montre les véhicules des caméras, `ville.html` affiche la ville seule). Polices sous licence libre : voir `tueur/polices/LICENCES.txt`.

## Le grand plateau télé

Jeu télévisé à téléphones (`plateau/`), de 1 à 12 joueurs, 7 à 15 minutes, personne à l'ordinateur. Pensé d'abord pour une télé ou un mur (« Image au mur ou sur une télé » dans l'accueil), il marche aussi au sol, avec un rappel retourné en bas de l'image. L'écran est un studio de télévision ; chaque téléphone est le pupitre d'un candidat, qui peut mettre sa photo sur le bandeau.

Six manches s'enchaînent toutes seules :

1. **Tous au tableau** : une question, quatre réponses, plus on est rapide plus on marque (50 à 100 points).
2. **Doigt sur le buzzer** : quatre indices tombent un par un (200, 160, 120 puis 80 points). Le premier qui buzze a 9 secondes ; s'il se trompe, il perd 50 points et sort de l'énigme.
3. **La minute éclair** : vrai ou faux à toute vitesse, chacun à son rythme sur son téléphone. À partir de cinq bonnes réponses de suite, elles valent 30 points au lieu de 20.
4. **Au plus près** : un nombre à deviner, les plus proches marquent (150, 100, 60 points…), 100 points de plus pour le nombre exact.
5. **La mise secrète** : on ne connaît que le thème, on mise, puis la question arrive.
6. **Sous pression** : les deux premiers du classement se font face, chacun à côté d'une cuve. Une bonne réponse fait monter celle d'en face, une erreur fait monter la sienne ; les autres choisissent un camp et poussent avec lui. La première cuve qui explose a perdu. À un seul joueur, l'adversaire est « La Régie ».

- Quatre jokers par émission, à jouer pendant les questions : Balai (deux mauvaises réponses en moins), Antisèche (voir ce que les autres ont répondu), Givre (l'écran du mieux classé gèle, il doit frotter), Double (points doublés, ou 60 points perdus).
- Aucun arbitre : départ dès que tout le monde a touché « Prêt », étape suivante dès que tout le monde a touché « Suite », gage pour le dernier, nouvelle émission d'un seul appui. Arrivées et départs possibles en cours de route, un finaliste qui s'en va est remplacé.
- Buzzer juste : chaque téléphone cale son horloge sur celle de l'écran et envoie l'heure de son appui. Un relais lent ne fait pas perdre la main.
- La photo va directement du téléphone à l'écran (WebRTC), jamais par les relais publics, et n'est gardée nulle part.
- Les questions déjà vues ne reviennent qu'une fois la réserve épuisée (localStorage `gp_vus`).

Boutons de l'écran, aussi réglables depuis les téléphones : manche de départ, durée (express, normale, grand soir), difficulté (tout public, mélangées, corsées). Touches : → passe à la suite, ← revient au début de la manche.

Fichiers (`plateau/`) : `questions.js` (171 questions, 46 énigmes, 140 vrai ou faux, 39 nombres, 24 gages, répliques et publicités : c'est le fichier des textes), `ecran.js` (déroulé, relais, affichage ; réglages en tête : `DUREES`, `NIVEAUX`, `PTS_IND`, `PTS_NB`, `PRES`, `T_…`), `studio.js` (le décor : les images de `img/` contiennent chacune un groupe de projecteurs, mélangés et colorés en direct), `sons.js` et `son/` (la musique, composée par `outils/musique.py`), `m.html` et `manette.js` (le téléphone), `polices/`, `outils/` (fabrication du studio avec Blender, de la musique, et bancs de test : voir `outils/LISEZMOI.md`). Crédits : `plateau/LICENCES.txt`.

## La disparue du lac

Enquête coopérative à téléphones (`lac/`), de 1 à 12 joueurs (c'est mieux à partir de 3), 15 à 20 minutes, personne à l'ordinateur. Brumeval, 15 août 1996 : pendant le feu d'artifice de la fête du lac, Solène Aubry, monitrice de voile, disparaît. Sa barque est retrouvée vide, l'affaire est classée. Trente ans plus tard, on vide le lac pour réparer le barrage et on trouve un bidon étanche : des photos, des lettres, des cassettes. L'image montre le lac vu du ciel, la nuit de la fête ; c'est le tableau d'enquête commun, avec les quatre suspects épinglés autour.

Le principe : à chaque chapitre, les pièces du dossier sont réparties entre les téléphones, et personne n'a les mêmes. Une photo se regarde (on peut l'agrandir), un papier se lit, une cassette s'écoute. Il faut donc se raconter ce qu'on a sous les yeux pour répondre à la question du chapitre.

- Quatre chapitres : le rendez-vous, ce qu'elle avait vu, la barque vide, quatre alibis. Aux trois premiers, l'équipe répond ensemble depuis les téléphones : la réponse part quand tout le monde est d'accord, ou quand une majorité tient huit secondes. Une fausse piste barre la réponse et coûte une étoile (trois essais). Un indice arrive à la moitié du temps.
- Au dernier chapitre, chacun accuse en secret un des quatre suspects. Puis viennent le verdict, le mobile, le récit de la nuit, et un téléphone qui sonne : celui d'un joueur tiré au sort, qui décroche pour toute la tablée. S'il ne répond pas, un autre sonne, puis l'écran prend l'appel.
- La vérité change à chaque partie : la personne que Solène fuyait est tirée au sort parmi les quatre, et les pièces qui la désignent changent avec elle (photo des fûts, journal de bord, lettre du laboratoire, et les quatre preuves d'alibi). Les trois innocents ont chacun un petit secret, révélé à la fin.
- Bilan : étoiles, grade, et un gage pour ceux qui ont accusé à tort (ou, à défaut, pour le champion des fausses pistes).
- Au sol, un rappel court est écrit à l'envers en bas de l'image pour ceux qui sont de l'autre côté, et les récits s'affichent aussi sur les téléphones. Au mur ou sur une télé, rien n'est retourné.

Boutons de l'écran : temps par chapitre (3, 4 ou 6 minutes), « Cassettes : avec les voix » ou « texte seulement » (les téléphones affichent alors la transcription), arrêter la partie, nouveau code, régler l'image. Sur chaque cassette, un bouton « Lire la transcription » reste disponible.

Fichiers (`lac/`) : `affaire.js` (les suspects, les chapitres, toutes les pièces, les gages, l'appel de la fin : c'est le fichier des textes, lu par l'écran et par les téléphones), `ecran.js` (déroulé, relais, dessin du tableau), `sons.js` (grillons, feu d'artifice, sonnerie, fabriqués par le navigateur), `m.html` et `manette.js` (le téléphone : pièces, visionneuse, cassettes, appel), `img/` (le lac de nuit et vidé, les photos du dossier, calculés en 3D avec Blender), `son/` (les onze cassettes, en voix de synthèse passées par un effet de bande), `polices/`, `outils/` (scripts des images et des cassettes, banc `tlac.mjs` qui joue une enquête entière avec de faux téléphones : voir `outils/LISEZMOI.md`). Crédits des voix et des polices : `lac/LICENCES.txt`.

## La scène de crime

Jeu coopératif à téléphones (`crime/`), de 1 à 12 joueurs, 6 à 12 minutes, personne à l'ordinateur. L'image est la pièce du crime vue de dessus : le bureau d'Hector Magot, antiquaire, retrouvé mort à minuit passé. Six suspects, six pistes cachées dans la pièce.

Chaque téléphone est un outil de la police scientifique, et sa vue est une fenêtre sur la pièce : on la fait glisser du doigt comme une carte, l'outil reste au centre, et on le voit se promener sur la grande image. Trois outils TROUVENT : la lampe UV (traces de pas, traces de main et sang essuyés), le détecteur de métaux (il sonne de plus en plus vite), la caméra thermique (ce qui est encore chaud). Trois outils ANALYSENT ce que les premiers ont trouvé : la loupe (mise au point), la poudre à empreintes (on frotte l'écran), le kit ADN (on prélève, puis on agite le téléphone). Une piste a donc toujours besoin de deux joueurs. Les outils trouvent aussi des fausses alertes (le radiateur, le chat, le tonic…), et deux pistes ne mènent qu'à la victime.

Chaque analyse livre un fait sur le coupable (semelle, empreinte, groupe sanguin, bijou perdu, mobile, homme ou femme). Les cinq fichiers sur les suspects sont répartis entre les téléphones : il faut se les lire à voix haute. Chaque fait laisse trois suspects possibles, jamais les mêmes : il en faut au moins trois pour être sûr. Quand le temps est écoulé, ou quand six joueurs sur dix le demandent, on vote ; la pièce rejoue alors le crime, puis désigne le coupable. Affaire résolue : médaille et grade. Erreur judiciaire : contravention, avec un gage pour toute l'équipe.

Tout s'enchaîne seul : départ 25 secondes après le deuxième téléphone (ou dès que tous ont touché « Prêt »), outils et fichiers redistribués quand quelqu'un arrive ou s'en va, coups de pouce du légiste quand plus rien n'avance, nouvelle affaire toute seule (l'affaire est tirée au sort à chaque fois). Le jeu se joue image au sol comme au mur ou sur une télé (rien n'est alors écrit à l'envers ; au sol, chaque téléphone peut tourner sa vue pour qu'elle corresponde à ce qu'il voit de sa place). Boutons de l'écran : plein écran et son, durée (6, 9 ou 12 minutes), nouveau code, régler l'image.

Fichiers (`crime/`) : `commun.js` (suspects, outils, lieux de la pièce, sortes de pistes, fausses alertes, tirage d'une affaire, dessins des empreintes et des semelles : le fichier à retoucher pour les textes), `ecran.js` (déroulé, relais, affichage ; réglages en tête : `DUREES`, `AIDE1`, `AIDE2`, `GAGES`), `sons.js` (contrebasse et bruitages, fabriqués par le jeu), `m.html` et `manette.js` (le téléphone : la vue, les trois gestes du labo, les fichiers, le vote), `img/` (la pièce et les six portraits, calculés avec Blender), `outils/` (scripts des images et bancs de test : voir `outils/LISEZMOI.md`). Liaison directe WebRTC reprise de `serveur/direct.js`, relais MQTT en secours. Polices sous licence libre : `crime/polices/LICENCES.txt`.

## Le petit bac

Jeu à téléphones (`bac/`), de 1 à 12 joueurs, 3, 5 ou 8 manches, personne à l'ordinateur. L'image est un tableau noir d'école, le téléphone une copie à grands carreaux. Une lettre est tirée, chacun remplit six catégories, et le premier dont la copie est pleine touche STOP.

La correction se fait catégorie par catégorie. Un mot connu du dictionnaire est accepté d'office (petites fautes de frappe pardonnées, articles et accents ignorés). Un mot inconnu est soumis aux autres joueurs : il est refusé si plus de la moitié le refusent. Points : 10 pour un mot unique, 5 pour un mot en double, 15 pour qui est seul à avoir trouvé (dès 3 joueurs), 5 de plus pour la réponse la plus drôle des catégories pour rire, et tout compte double à la dernière manche. Le dernier a un gage.

Avant le départ, n'importe quel téléphone choisit le thème (Mélange, Classique, Soirée), le temps (60, 90, 120 s) et le nombre de manches, puis « On commence ». Chaque lecture se ferme dès que tous ont touché « Suivant » ; flèche droite au clavier : la suite.

Fichiers (`bac/`) : `categories.js` (catégories et gages : le fichier des textes), `regles.js` (comparaison des mots, points), `dico.js` (dictionnaire fabriqué, ne pas le modifier à la main), `ecran.js` et `ecran.css` (déroulé et tableau ; durées en tête), `sons.js`, `m.html` et `manette.js` (le téléphone), `outils/` : `mots.txt` (listes de mots à compléter), `dico.mjs` (refait `dico.js`), bancs `tregles.mjs`, `tbac.mjs` (partie entière avec de vraies pages de téléphone), `tdep.mjs` (imprévus), `vignette.mjs`. Licences : `LICENCES.txt`.

## Le juke-box des invités

Playlist faite par les invités (`jukebox/`). C'est une application à part entière, à laisser affichée toute la soirée sur une tablette accrochée au mur, et qui garde sa carte dans GeoBoum perso. L'écran est un mur de disques : la pochette en cours, le vinyle à la couleur de l'invité qui l'a choisie, les prochaines chansons et le QR code. Chaque invité scanne le code, cherche une chanson et l'ajoute, sans compte Spotify. C'est l'appareil aux commandes, connecté une fois avec Spotify Premium, qui cherche, crée la playlist « Juke-box du 23 décembre 2026 » sur le compte de l'hôte, la remplit et la fait jouer.

- **La recherche** se conduit comme celle de Spotify, sur le téléphone et sur l'écran : tout apparaît pendant la frappe (meilleur résultat, titres, artistes, albums), un artiste ou un album s'ouvre, la flèche ou la touche retour ramène d'où l'on vient. « + » ajoute, la coche retire, le cœur soutient la chanson d'un autre. Sur l'écran, le prénom n'est demandé qu'au moment d'ajouter. Spotify ne donne plus les « titres populaires » d'un artiste aux petites applications : sa page montre les titres que la recherche met en premier.
- Chacun son tour : la 2e chanson d'un invité passe après la 1re des autres. Trois chansons en attente par invité au plus (réglable).
- Un cœur fait gagner un tour à une chanson, trois tours au plus. Proposer une chanson déjà dans la liste lui donne un cœur.
- **La chanson suivante** est toujours sur l'étagère « À suivre », et sur les téléphones. Quand aucun invité n'attend, c'est celle que Spotify jouera de lui-même, lue dans sa file d'attente (ruban « Playlist », « Album » ou « Spotify »). Elle disparaît quand Spotify ne la donne pas, et pendant un blind test.
- **Zapper à plusieurs** : la chanson change dès que la moitié des téléphones ouverts sur le juke-box a touché « Zapper » (deux au moins). L'écran montre une pastille par voix nécessaire, sans dire qui vote. Cela vaut aussi pour les chansons de l'hôte. Celui qui a proposé la chanson peut la passer seul.
- La première chanson part 12 secondes après avoir été ajoutée ; si l'hôte écoutait déjà sa musique, elle attend la fin de la chanson en cours. La touche → la lance tout de suite, puis passe à la suivante. Si la musique est en pause, un invité peut la relancer.
- Toucher l'écran fait apparaître les commandes : ajouter une chanson sans téléphone, pause, suivante, volume, plein écran, réglages.
- La playlist reste modifiable dans Spotify : ce que l'hôte y ajoute ou en retire est repris par l'écran en moins d'une minute. Elle reste sur son compte après la soirée. Le réglage « Les invités peuvent garder la playlist » la rend visible par lien.
- Si Spotify refuse de créer la playlist, le juke-box joue quand même les chansons une par une et le dit dans les réglages.

**D'où sort le son.** Réglages, étape 2 : n'importe quel appareil Spotify ouvert (enceinte, PC, téléphone), ou « Cet écran », qui joue la musique dans la page elle-même (Web Playback SDK, droits `streaming user-read-email user-read-private` à accorder une fois).

**Plusieurs écrans.** Un seul appareil commande la musique (`chef`), les autres recopient (`copie`). Réglages, « Ouvrir ailleurs » : un code pour une tablette ou un PC, qui prend les commandes avec la liste en cours ; un autre pour la télé (ou le téléphone recopié sur la télé), qui montre la même chose sans compte Spotify. Deux appareils connectés avec la même clé Spotify se trouvent seuls. Les relais publics ne voient qu'une empreinte de cette clé.

**Pendant les jeux.** Un jeu qui pilote Spotify le signale par `lib/prise.js` ; le juke-box se fige, puis reprend sa chanson où elle en était quand le jeu rend la musique ou se ferme. Pendant un blind test, les titres sont cachés. La liste est gardée 14 heures.

**Installer sur Android.** Ouvrir l'adresse dans Chrome, menu, « Ajouter à l'écran d'accueil ». Si GeoBoum perso est déjà installé sur la tablette, Chrome ne propose pas l'installation mais « Créer un raccourci » ; pour avoir l'application, installer le juke-box avant GeoBoum perso.

Fichiers (`jukebox/`) : `moteur.js` (liste, ordre, playlist, lecture ; réglages en tête : `REG`, `COEUR`, `DEPART`, `DUREEMAX`), `mur.js` et `mur.css` (l'affichage seul, tous formats), `ecran.js` (relais, rôles des écrans, commandes, réglages), `son.js` (le son dans la page), `m.html` et `manette.js` (le téléphone), `recherche.js` et `recherche.css` (la recherche, commune au téléphone et à l'écran), `idees.js` (recherches proposées), `manifest.webmanifest` et `icones/` (l'application), `polices/`, `outils/` (fabrication des images et bancs de test : voir `outils/LISEZMOI.md`). Crédits : `jukebox/LICENCES.txt`.


## Le mur de photos

Une application à laisser affichée toute la soirée (`photos/`), sur la tablette au mur, le PC ou la télé, comme le juke-box. Chaque invité scanne le QR code, prend une photo (ou en choisit dans son téléphone), ajoute une légende s'il veut, et la photo s'accroche au mur devant tout le monde.

- **Le mur** : des guirlandes en travers d'un mur vert sombre, des photos façon polaroïd pendues par des pinces à linge. Une photo qui arrive sort en grand, « se développe », puis va s'accrocher. Ensuite les photos se relaient sur les fils (toutes passent) et, de temps en temps, l'une revient devant, « à l'honneur ». Les places libres portent des idées de photo. Toucher la carte du QR code l'agrandit pour la scanner de loin.
- **Sur le téléphone** : « Prendre une photo », « Choisir dans mes photos » (dix d'un coup au plus), la liste de ses photos avec « Retirer », et le mur entier en petit, avec un cœur à donner et « Enregistrer ». Aucune appli, aucun compte.
- **Les photos ne vont pas sur Internet.** Elles sont gardées dans l'appareil qui affiche le mur (et dans chaque autre écran de la soirée, qui en garde sa copie). Elles restent là si la page se ferme. « Télécharger l'album » en fait un fichier zip, à faire à la fin de la soirée.
- **Personne d'autre ne peut les voir.** Les relais du site sont publics : tout ce qui y passe est donc chiffré avec la clé de la soirée, qui ne voyage que dans le QR code (`lib/applis.js`). Sans avoir scanné le code, on ne lit rien et on ne peut rien accrocher. Le téléphone réduit la photo à 1600 points avant de l'envoyer, ce qui efface aussi la position GPS cachée dans le fichier.
- **Retirer une photo** : chacun retire les siennes depuis son téléphone ; l'hôte retire n'importe laquelle depuis l'album du mur (deux appuis). Une photo retirée l'est sur tous les écrans et ne revient pas.
- **Plusieurs écrans** : le premier ouvert tient le mur, les autres recopient (réglages, « Sur un autre écran »). Si le premier s'éteint, un autre prend sa place tout seul.

Réglages (toucher l'écran, puis la roue) : nom de l'album, télécharger, voir ou retirer des photos, nouvel album (l'ancien est gardé à part), taille des photos, rythme, déclic, et « les invités voient le mur sur leur téléphone » (Oui par défaut).

Fichiers (`photos/`) : `mur.js` et `mur.css` (l'affichage), `album.js` (les photos gardées dans l'appareil, le zip), `tuyau.js` (l'échange chiffré, tranche par tranche, en direct par le Wi-Fi quand c'est possible, sinon par le relais), `image.js` (réduire une photo, idées de photo), `ecran.js`, `m.html` et `manette.js` (le téléphone). Bancs dans `photos/outils/` (voir `LISEZMOI.md`).

## Les missions secrètes

Une application à laisser affichée toute la soirée (`missions/`), sur la tablette au mur, le PC ou la télé, comme le juke-box. Chaque invité scanne le QR code, devient un agent avec un nom de code, et reçoit **une mission secrète à la fois** sur son téléphone : faire dire un mot à quelqu'un, lui faire faire quelque chose, réussir un geste sans se faire remarquer, ou retrouver son contact grâce à une phrase de passe.

- **Le mur** est un tableau à volets, comme dans une gare. Il annonce chaque réussite en nommant la victime (« Julie a dit « girafe » »), jamais l'agent. Entre deux annonces : les dernières nouvelles, le classement par noms de code, des avis à la population.
- **Sur le téléphone**, la mission est dans une chemise « top secret » qui ne s'ouvre que quand on la touche, et qui se referme toute seule (une minute, ou « Cacher »). Les actions restent en bas, sous le pouce ; on désigne quelqu'un, puis on confirme ; « Une idée ? » souffle une façon de s'y prendre ; plus bas, le tableau du mur en direct. Elle reste là si le téléphone se verrouille, si la page est fermée puis rouverte, et pendant les autres jeux de la soirée.
- **Réussie** : l'agent dit qui s'est fait avoir, il gagne ses étoiles, se repose deux minutes puis reçoit la suivante. **Démasqué** (quelqu'un a deviné sa mission et l'a dit tout haut) : celui qui l'a démasqué gagne une étoile. **Une autre mission** : une fois toutes les cinq minutes.
- **Tout le monde gagne ensemble** : les étoiles de tous font monter l'agence en grade, de « Agence de quartier » à « Agence galactique ».
- **Opération générale** : de temps en temps, tous les téléphones reçoivent le même ordre, le mur fait le compte à rebours puis affiche « MAINTENANT ! », et tous les agents font la même chose en même temps.
- **La maison réagit** : à chaque réussite, les lampes reliées à GeoBoum perso le saluent par une houle douce et l'annonce descend en haut des autres écrans de la soirée, sur un petit tableau à volets (en double au sol, pour se lire des deux côtés). Ni l'un ni l'autre pendant un jeu, une alerte, minuit ou les Oscars ; ce qui est arrivé pendant un jeu est résumé après. Une opération générale automatique attend elle aussi la fin du jeu.
- **Missions pas lues** : si des agents n'ont pas ouvert leur chemise, le mur invite tout le monde à regarder son téléphone.
- **Dévoilement final** : quand la moitié des agents présents le demande depuis son téléphone (ou depuis les réglages du mur), le tableau révèle qui se cachait derrière chaque nom de code, puis le meilleur agent, le pigeon de la soirée et le meilleur détective.

Réglages (toucher l'écran, puis la roue) : ton des missions (« Pour tout le monde » ou « Entre amis »), fréquence des opérations générales, son du tableau, lampes, annonce sur les autres écrans, « Ouvrir ailleurs » pour un second écran qui recopie, nouvelle soirée. La soirée est gardée 14 heures sur l'appareil qui affiche le mur : on peut le recharger ou passer à un autre jeu sans rien perdre.

Fichiers (`missions/`) : `listes.js` (les 153 missions, phrases de passe, opérations, noms de code, grades : tout le texte est là), `moteur.js` (les règles, durées en tête dans `D`), `tableau.js` (le tableau à volets), `sons.js`, `ecran.js`, `mur.css`, `m.html`, `tel.css` et `manette.js` (le téléphone), `kraft.webp` et `papier.webp` (matières calculées par `outils/textures.py`). `ensemble/missions.js` montre les annonces sur les autres écrans et parle aux lampes (protocole en tête du fichier). La mission de chacun ne part que vers son téléphone, chiffrée avec la clé de la soirée (`lib/applis.js`). Bancs dans `missions/outils/` (voir `LISEZMOI.md`).

## Le détecteur de mensonges

Jeu de bluff à téléphones (`mensonge/`), de 2 à 12 joueurs, pensé d'abord pour la télé, personne à l'ordinateur. L'image est une vieille machine posée sur un bureau d'interrogatoire : un cadran, trois plumes sur du papier qui défile, deux gyrophares.

Au début, tout le monde prépare son histoire en même temps : trois sujets au choix sur le téléphone, puis on décide en secret, vérité ou mensonge (chaque sujet a un mensonge prêt à raconter pour ceux qui n'ont pas d'idée). Ensuite les suspects s'enchaînent sans attente. Le suspect garde le pouce sur son empreinte : son téléphone envoie les vrais petits mouvements de sa main, qui dessinent la courbe rouge et agitent l'aiguille ; s'il lâche, « contact perdu ». Les autres poussent l'aiguille en direct (« J'y crois », « Mensonge ! »), posent des questions pièges, votent. La machine s'affole, hésite, puis donne la réponse. Un point par bon vote, un point par personne trompée ; le joker « sûr et certain » joue double dans les deux sens, une fois par tour ; le dernier suspect compte double. Tous les deux ou trois suspects (à partir de 4 joueurs), la machine sonde la pièce : chacun répond oui ou non en secret, puis devine combien ont avoué.

La machine ne sait rien avant le verdict : l'aiguille ne donne pas d'indice, et ce que chacun a décidé ne part jamais dans le message commun. Chaque étape se ferme dès que tout le monde a répondu. Départ 3 secondes après « On commence ! », nouvelle partie dès que quelqu'un touche « On rejoue ! ». Un retardataire reçoit un dossier et passe en dernier ; un suspect qui s'en va est remplacé par le suivant. Boutons de l'écran : plein écran et son, passer (ou flèche droite), réglages (passages, temps pour raconter, questions pièges, sujets tout public ou entre adultes, sondages, musique, nouveau code), régler l'image.

Fichiers (`mensonge/`) : `sujets.js` (tous les textes : le fichier à retoucher pour ajouter des sujets), `ecran.js` (déroulé et affichage ; durées en tête du fichier), `machine.js` (cadran, aiguilles, papier, lampes, fumée, dessinés par-dessus les images), `empreinte.js` (les douze empreintes, calculées), `sons.js`, `m.html` et `manette.js` (le téléphone), `img/` (la machine en trois éclairages, calculée avec Blender), `outils/` (script de l'image et bancs de test : voir `outils/LISEZMOI.md`). Liaison directe WebRTC reprise de `serveur/direct.js` pour le capteur, relais MQTT en secours. Polices sous licence libre : `mensonge/polices/LICENCES.txt`.

## Ni oui ni non

Jeu à téléphones (`ouinon/`), de 2 à 12 joueurs (on peut l'essayer seul), pour la télé ou le mur d'abord, au sol aussi, personne à l'ordinateur. L'image est un bureau d'interrogatoire vu de dessus : un magnétophone à bandes, une feuille où les questions se tapent à la machine, la fiche de l'invité, la planchette des mots interdits, un chronomètre.

Chacun son tour passe « sur le gril », debout face aux autres, son téléphone tenu comme un micro. L'écran enchaîne les questions pièges (10, 14 ou 18 par passage) ; il faut répondre vite et à voix haute, sans jamais dire un mot interdit. Les autres forment le jury : leur téléphone est un gros buzzer. Au premier buzz, le magnétophone rembobine, l'écran fait réécouter les dernières secondes, et le jury vote « coupable » ou « non coupable » (à égalité, le doute profite à l'accusé ; avec un seul juré, c'est lui qui maintient ou retire). Coupable : le passage s'arrête. Non coupable : on reprend, et le buzzer du fautif est grillé 9 secondes. Quand on croit que c'est fini (« Bravo, c'est fini ! »), il reste deux questions. À la fin : classement, palmarès, bêtisier des aveux réécoutés, et une peine pour le dernier.

Ce que fait le micro (celui de l'invité sur le gril seulement, ouvert quand il touche « Je suis prêt », refermé à la fin de son passage) : la question suivante tombe dès qu'il a fini de répondre et le chronomètre s'arrête dès qu'il parle (sinon « trop lent », question perdue) ; son téléphone garde les dernières secondes, et les envoie à l'écran seulement après un buzz. La machine ne reconnaît aucun mot : ce sont toujours les joueurs qui jugent. Sans micro (refusé, vieux téléphone), le jeu continue à rythme fixe et le jury juge à l'oreille. La voix voyage comme dans le karaoké des bruitages : liaison directe chiffrée dans la maison (WebRTC), sinon par le relais mais chiffrée de bout en bout ; rien n'est écrit sur un serveur, tout disparaît à la partie suivante ou quand on ferme la page.

Quatre niveaux, un par tour de table : « Classique » (oui, non), « Sans filet » (plus ouais, nan, si), « Le mot maudit » (plus un mot rien que pour soi : « voilà », « peut-être », « euh »…), « Cauchemar » (deux mots maudits, moins de temps). Points : 10 par question tenue, 40 si on sort libre, 30 pour un buzz confirmé, 15 de moins pour une fausse alerte (et 15 pour l'accusé). Départ 3 secondes après « Lancer la partie » sur un téléphone ; flèche droite ou bouton « Passer » pour la suite ; réglages de l'écran et des téléphones : niveau de départ, passages sur le gril, questions par passage, musique, nouveau code.

Fichiers (`ouinon/`) : `questions.js` (les 408 questions par rafales de trois, les mots maudits, les fausses fins, les 18 peines : le fichier à retoucher, règles d'écriture en tête), `ecran.js` (déroulé et affichage ; durées et points en tête du fichier), `sons.js` (tous les sons et la musique, fabriqués par le navigateur), `voie.js` (transport et chiffrement de la voix), `capte.js` (le micro), `m.html` et `manette.js` (le téléphone ; les seuils de « il parle » sont en tête), `img/` (le bureau en trois éclairages et les bobines, calculés avec Blender), `outils/` (script de l'image et banc de test : voir `outils/LISEZMOI.md`). Polices sous licence libre : `ouinon/polices/LICENCES.txt`.

## Accueil « tout sur un écran » (menu.html, 29/12)

L'accueil tient en trois lieux, un onglet chacun : « Sur la télé », « Au sol » et « L'ambiance de la fête » (ce qui reste allumé pendant la soirée : juke-box, photos, missions, lumières…), plus « Mes favoris » (ci-dessous). Dans les deux premiers, tous les jeux sont visibles d'un coup, une colonne par famille. La recherche porte sur les trois lieux à la fois. Un clic sur un jeu ouvre sa fiche ; le gros bouton le lance là où dit l'onglet (il pose `ECRAN.choisit('mur'|'sol')` avant d'ouvrir le jeu).
Les cartes restent écrites dans menu.html comme avant (une carte `<a class="jeu">` dans une grille) : le script du bas de page les range. Ce rangement remplace les rayons du 24/12.

Les familles sont dans `lib/rangement.js` (mode d'emploi en tête du fichier), que la télécommande (`ensemble/m.html`) lit aussi pour ranger sa liste de jeux de la même façon.
Pour ajouter un jeu : écrire sa carte au format habituel, puis ajouter son adresse dans une famille de `TELE` et, ou, de `SOL` de `lib/rangement.js` (ou écrire `data-famille="Rire"` sur la carte). Le lieu ne change pas : « sur la télé » si l'adresse est dans `AU_MUR` de menu.html, « au sol » si le jeu ne demande pas de téléphones ou s'il est dans `AU_SOL_AUSSI`. Une carte qu'aucune famille ne cite paraît dans une colonne « Nouveautés ». Une appli de soirée absente de `AMB` paraît de même dans l'onglet de l'ambiance.
Deux versions d'un même jeu (3D et 2D, Sol en lave avec ou sans Spotify) tiennent sur une seule ligne : table `VERSIONS`. Les cartes de `CACHES` (le bar) restent dans la page sans être montrées.
Les filtres estompent ce qui ne correspond pas ; « 10 minutes ou moins » et « Jouable à 2 » lisent les fiches du pilote (`ensemble/pilote-prog.js`).

### Mes favoris (30/12)

Chaque jeu a un cœur, au survol de son nom (toujours visible au doigt sur téléphone) et dans sa fiche (« Ajouter à mes favoris »). L'onglet « Mes favoris » les montre en grandes vignettes, rangés par lieu, dans l'ordre où on les a marqués. Un jeu retiré depuis cet onglet pâlit et y reste jusqu'à la visite suivante, pour rattraper un clic de trop. Dans la télécommande, « Mes favoris » est la première famille de la liste des jeux (seulement ceux qui conviennent à l'écran visé), et le cœur se met dans la fiche dépliée d'un jeu.

`lib/favoris.js` tient la liste (`localStorage`, clé `geogame_favoris`, format en tête du fichier). Chaque appareil a la sienne ; la télécommande et les écrans de la soirée les accordent entre eux par leur liaison chiffrée dès qu'ils sont reliés : l'écran annonce une empreinte de sa liste (`fv`), le téléphone envoie la sienne si elle diffère (ordre `fav`), le geste le plus récent l'emporte jeu par jeu. Les invités n'y ont pas accès. Rien à faire pour un nouveau jeu : son cœur vient avec sa ligne.

Banc : `node ensemble/outils/tfavoris.mjs` (site sur 8800, relais local sur 8899 ; 38 contrôles, moins d'une minute).

## Tour du monde : les cartes

`musique/?jeu=monde` : on répond en posant un ballotin (petit sac de sable) sur une grande carte en relief projetée au sol. Huit étapes (planète, Europe, France, Afrique, Asie, Océanie, Amérique du Sud, Amérique du Nord), quatre questions par étape, 569 lieux en tout. À la réponse, le pays ou la région se soulève de la carte ; pour une ville ou un petit pays, une épingle et trois cercles de distance (en kilomètres) désignent le ballotin le plus proche. Sans arbitre : chacun compte ses points.

- Les cartes (`musique/carte/`) sont calculées, pas dessinées à la main : relief ombré à partir des altitudes Terrain Tiles (NASA SRTM, USGS GMTED2010, NOAA ETOPO1), frontières, lacs, fleuves et mers de Natural Earth (point de vue français), régions françaises reconstituées à partir des communes (IGN, Insee, geo.api.gouv.fr). Tout est du domaine public ou sous licence ouverte.
- Trois fichiers par carte : `<carte>.webp` (une couleur par pays, jamais la même que le voisin), `<carte>-x.webp` (sans frontières ni couleurs, pour le niveau Expert) et `<carte>.json` (le contour de chaque réponse). La planète existe en deux formes : `monde` pour une image large, `mondec` pour une image carrée.
- Chaque carte est cadrée pour tenir dans une image carrée de 2,5 m : tous les lieux demandés restent dans l'image, quelle que soit sa forme.
- Réglage « Forme de l'image au sol » : « Carrée » si le projecteur écrase une image d'écran large dans un carré (les cercles de distance restent ronds au sol).
- Pour refaire les cartes ou ajouter des lieux : scripts Python dans les fichiers du projet (`jeux-au-sol/sources/monde/`, voir son LISEZMOI). `patch_monde.py` remet le jeu et les cartes dans `musique/index.html` : à relancer si cette page est regénérée.

## La France géante

`france/` : une grande carte de France en relief, vue du ciel, projetée au sol. Une question s'affiche (« Où est le Mont-Saint-Michel ? », « D'où vient le reblochon ? », « Où passe la Loire ? »), chacun pose son ballotin avant la fin du compte à rebours, puis la nuit tombe, un projecteur cherche et la réponse s'allume. Rond d'or : 3 points, argent : 2, bronze : 1 (50, 100 et 200 km). Pour un fleuve, les bandes suivent son cours ; pour une région, un département ou un massif, il faut poser dedans. Le jeu ne voit pas les ballotins : chacun compte ses points, sans arbitre, et tout s'enchaîne tout seul.

- Trois manches de plus en plus difficiles (Tour de chauffe, Les voyageurs, Les experts), 193 questions en sept thèmes, jamais deux fois la même avant d'avoir fait le tour. Surprises : une question avec la carte à l'envers, une question de nuit aux seules lumières des villes, la dernière compte double.
- Réglages : niveau de départ, pour qui (enfants : questions faciles et ronds plus larges ; experts : l'inverse), questions par manche, temps pour poser, temps de lecture, surprises, forme de l'image (« Carrée » si le projecteur écrase l'image en carré), rappel retourné, musique, bruitages, thèmes.
- La carte est calculée à partir de données ouvertes : altitudes et fonds marins (Terrain Tiles), couleurs réelles sans nuage (ESA WorldCover, images Sentinel-2 de Copernicus, CC BY 4.0), cours exact des fleuves (OpenStreetMap), limites des régions et départements (IGN, Insee). Chaque réponse a été vérifiée : le point tombe bien dans la commune attendue (geo.api.gouv.fr).
- `france/questions.js` : les questions, une par ligne (texte, réponse, position, phrase lue avec la réponse). `france/pays.js` : distances des ronds, thèmes, manches, textes. `france/LISEZMOI.md` : comment refaire la carte ou ajouter une question.
- Le déroulé, les panneaux et le rendu de la carte sont dans `lib/carte-geante/`, communs avec L'Europe géante : voir `lib/carte-geante/LISEZMOI.md`.

## L'Europe géante

`europe/` : le même jeu que La France géante, sur une grande carte de l'Europe en relief (de l'Islande à Chypre, du cap Nord à Malte, 4 160 km de côté). Une question s'affiche (« Où est Budapest ? », « À quel pays est ce drapeau ? », « D'où viennent les gaufres ? », « Où coule le Danube ? »), chacun pose son ballotin, puis la nuit tombe et la réponse s'allume avec une phrase à retenir. Rond d'or : 3 points, argent : 2, bronze : 1 (150, 350 et 600 km). Pour un pays, une île, une mer ou un massif, il faut poser dedans ; pour un fleuve, les bandes suivent son cours.

- 199 questions en six thèmes : capitales, drapeaux (aux vraies proportions), monuments, à table, fleuves, montagnes, mers et îles, histoires étonnantes. Trois manches (Le départ, Le grand voyage, Les explorateurs) et les mêmes surprises et réglages que La France géante.
- La carte est calculée à partir de données ouvertes : altitudes et fonds marins (Terrain Tiles), couleurs réelles sans nuage (ESA WorldCover, images Sentinel-2 de Copernicus, CC BY 4.0), côtes, frontières, fleuves et lacs (Natural Earth). Chaque réponse a été contrôlée : le point tombe dans le bon pays et à moins de 8 km de la ville attendue.
- `europe/questions.js`, `europe/pays.js`, `europe/traces.js` (contours de 44 pays, de l'Écosse, de 5 îles, 5 mers, 3 massifs et cours de 11 fleuves) : voir `europe/LISEZMOI.md`. Le jeu lui-même est dans `lib/carte-geante/`.
## Le bar de la soirée

Appli à laisser affichée toute la soirée (`bar/`), sur une tablette au mur, un PC ou la télé. Chacun commande son verre depuis son téléphone ; l'écran montre la commande, la recette et qui la prépare.

- **Pas de barman attitré.** N'importe quel invité ouvre « Derrière le bar » sur son téléphone, prend une commande (« Je m'en occupe »), suit la recette pas à pas puis dit « C'est prêt ! ». On peut aussi préparer son propre verre. Sans téléphone, « Commander ici » sur l'écran, et un appui sur un bon pour le dire prêt, servi ou l'annuler.
- **La carte suit ce qu'il y a au bar.** À la première ouverture, l'hôte coche ses bouteilles (« Ce qu'il y a au bar ») ; une boisson ne paraît que si tout ce qu'il lui faut est là. Quand une bouteille est vide, celui qui prépare le signale : les boissons concernées quittent la carte, les commandes en attente sont rendues à leurs invités avec un mot.
- **Sans alcool d'abord.** Treize boissons sans alcool en tête de carte, « Sans alcool pour moi » sur chaque téléphone, « Sans alcool seulement » dans les réglages pour une soirée avec des enfants. Un verre à la fois par invité, aucun compteur par personne, un mot gentil pour proposer de l'eau au troisième verre d'alcool, et la mention légale sur la carte.
- **Plusieurs écrans.** Un seul tient les commandes (gardées 14 h dans ce navigateur) ; les autres le recopient par son code (« Réglages », « Ouvrir sur un autre écran ») et peuvent aussi commander.

Fichiers (`bar/`) : `carte.js` (les 34 boissons, leurs doses, leurs gestes, et le stock : le fichier à retoucher pour ajouter une boisson), `ecran.js` (les commandes, le relais, les réglages ; durées en tête : `REG`), `mur.js` et `mur.css` (l'affichage seul, tous formats), `m.html` et `manette.js` (le téléphone), `teintes.js` (la couleur du papier de chaque photo, écrite par `outils/images.py`), `img/` (les photos). Sujet MQTT `jeuxausol-bar-v1/`, mémoire `bar_etat`, `bar_code`.

Les photos des verres sont calculées avec Blender (`bar/outils/`, voir son LISEZMOI) : chaque verre est posé sur un papier de couleur, en plein soleil, et la page prend exactement la couleur du papier.

## Les Oscars de la soirée

Appli à laisser affichée toute la soirée (`oscars/`), sur une tablette au mur, un PC ou la télé. Chacun vote en secret depuis son téléphone ; à la fin, la cérémonie ouvre les enveloppes.

- **Les votes.** Trois catégories au départ, une nouvelle toutes les huit minutes (neuf tirées au sort parmi trente-deux, façon cinéma : « Meilleur second rôle » récompense celui qui aide toujours). Une voix par catégorie et par téléphone, jamais pour soi, et l'on peut changer d'avis jusqu'à la cérémonie. Les invités proposent leurs propres catégories (deux chacun au plus) et ajoutent ceux qui n'ont pas de téléphone.
- **Le secret.** Ni l'écran, ni les téléphones, ni un écran qui recopie ne reçoivent un nom ou un score avant l'étape de la cérémonie qui le dévoile : seuls partent le nombre de voix, le nombre de noms en lice et une phrase (« Ça se joue à une voix »). Les messages passent chiffrés par la clé de la soirée (`lib/applis.js`).
- **La cérémonie.** « Lancer la cérémonie » (ou la touche →, ou l'heure fixée dans les réglages) donne deux minutes pour les dernières voix, puis tout s'enchaîne seul : ouverture, et pour chaque prix le titre, les nommés, l'enveloppe, le lauréat et un discours imposé de vingt-quatre secondes ; le Grand Prix va à celui qui a reçu le plus de voix de la soirée. Une égalité est tranchée par la salle en quinze secondes sur les téléphones ; si elle tient, la statuette est partagée. → passe à l'étape suivante, ← revient au prix d'avant ; ← pendant l'ouverture rouvre les urnes sans perdre une voix.
- **Plusieurs écrans.** Un seul tient les urnes (gardées vingt heures dans ce navigateur) ; les autres le recopient par son code (« Réglages », « Ouvrir sur un autre écran ») et peuvent commander la cérémonie. Le juke-box se met en pause pendant la cérémonie.

Fichiers (`oscars/`) : `categories.js` (les catégories, les discours imposés, les phrases : le fichier à retoucher), `moteur.js` (les règles, sans affichage ; durées en tête : `DUR`, `REG`), `ecran.js` (le relais, les affiches, la cérémonie, les réglages), `scene.js` (la statuette et le rideau, éclairés en direct : une image par groupe de lumières, additionnées en WebGL), `sons.js` et `son/`, `m.html` et `manette.js` (le téléphone), `icones.js`. Sujet MQTT `jeuxausol-oscars-v1/`, mémoire `os_etat`, `os_reg`, `os_code`.

La statuette (un dessin original), la scène et la musique sont fabriquées par `oscars/outils/` (voir son LISEZMOI), qui contient aussi les bancs : `regles.mjs`, `soiree.mjs`, `cap.mjs`.

## Les écrans de la soirée

`ensemble/` s'ouvre sur chaque écran de la maison, et chacun y reçoit un rôle, rangé dans l'adresse (`?r=…`, deux fenêtres d'un même PC peuvent ainsi en avoir deux) :

- `salon` : l'écran qui reste allumé toute la soirée (PC du salon, 34 pouces). Deux zones : les photos sur la moitié gauche, les missions sur l'autre. Le juke-box, laissé à la tablette, n'y est pas montré ; si ce PC est relié à Spotify, son cadre reste ouvert mais invisible, car il peut tenir la musique (elle ne se coupe pas et se pilote toujours de la télécommande). La case « Montrer le juke-box sur l'écran du salon » de la télécommande (`ens_jb`, ordre `juke`) le remet sous les missions. Ces deux bandes sont alors panoramiques : les missions et le juke-box ont pour cela une mise en page de plus (`pano`, dès que la zone ou l'écran est au moins deux fois plus large que haut), où le tableau et la pochette prennent toute la hauteur. Ses enceintes sont celles de la musique : c'est lui qui sonne.
- `tele` : la bestiole à l'accueil et aux pauses, les jeux à téléphones lancés depuis la télécommande, la cérémonie des Oscars.
- `sol` : le vidéoprojecteur. Une veille sombre, puis les jeux au sol (ouverts avec `ecran=sol`). Un même PC passe de `tele` à `sol` sans recharger la page.
- `tout` : un écran en plus (tablette, autre pièce). Toutes les applis, une à la fois, avec le tour automatique de l'ancienne page « sur un seul écran ». Le bar n'y est plus (`&bar` dans l'adresse le ramène).

Chaque appli et chaque jeu vit dans un cadre, à sa vraie taille. Une appli déjà tenue par un autre écran s'ouvre en copie (`#suit=CODE`) : un seul écran tient ses comptes. Les applis sont ouvertes avec `?qr=0` (`APPLIS.sansQR`) : leur carte de QR code se réduit à une invitation, les invités scannent **un seul QR code, celui de la soirée, imprimé en A4** (`ensemble/qr.html`, texte modifiable avant l'impression). Ce code porte la clé qui protège les photos : la feuille reste à la maison. Il ne change que si l'on prend une nouvelle soirée.

**La télécommande** (`ensemble/m.html`, script `tele.js`) est le téléphone de l'hôte : il scanne le QR code « Télécommande » des réglages d'un écran. Elle montre chaque écran et ce qu'il affiche, change d'appli, lance et arrête un jeu (la liste vient de l'accueil : jeux du mur pour la télé ; pour le vidéoprojecteur, seulement ceux où l'on joue debout sur l'image), appuie sur les commandes du jeu en cours, lance la cérémonie des Oscars, affiche 30 secondes le QR code des invités, coupe ou non la musique pendant les jeux, et liste les invités qui ont soif. Un autre appareil qui ouvre la page crée d'abord sa propre soirée : scanner son QR code avec la même télécommande propose de l'ajouter à la soirée en cours. Sur les pages des applis, le téléphone de l'hôte a un onglet « Régie » pour y revenir, et peut retirer n'importe quelle photo du mur.

**Tout se pilote du téléphone** : plus besoin de retourner à un PC pendant la soirée.

- « Boutons et réglages », sur la carte de chaque écran : l'écran relève les commandes de ce qu'il montre (`ensemble/miroir.js` : boutons, cases, listes, curseurs, champs de texte, avec leur titre et le texte de leur ligne), les joint à son état tant que la télécommande regarde, et appuie pour elle. On y trouve la fiche d'un jeu (réglages, « Lancer la partie », repris en tête), les réglages d'une appli, et cinq touches du clavier (← → Espace Entrée Échap). Rien de caché, de grisé ni de recouvert n'est relevé ; jamais un mot de passe ni un choix de fichier. Après un lancement de jeu, ce panneau s'ouvre tout seul.
- « La musique » : la chanson en cours du juke-box du salon, pause ou reprise, chanson suivante, volume.
- Un écran qui vient d'ouvrir la page sans rôle s'annonce quand même : la télécommande lui donne son rôle.
- Ce qu'aucune page web ne peut faire à distance, parce que le navigateur exige un vrai geste sur l'appareil : passer en plein écran (touche F11, une fois), laisser sortir le son avant un premier clic sur la page, ouvrir un choix de fichier ou une autre fenêtre (relier Spotify la première fois). La carte de l'écran le rappelle tant que ce n'est pas fait. Le volume général du PC et le passage du portable de la télé au vidéoprojecteur restent aussi sur place.

**La liaison** (`ensemble/regie.js`, mode d'emploi en tête du fichier) passe par les relais MQTT, sur `jeuxausol-regie-v1/<soirée>` : `…/e/<écran>` porte l'état de chaque écran toutes les 3 secondes (rôle, appli ou jeu devant, commandes offertes, assoiffés), `…/c` porte les ordres. Tout est chiffré (AES-GCM) avec la clé de la soirée **et** une clé d'hôte (`APPLIS.regie`) que seuls les écrans et le QR code « Télécommande » portent : un invité ne peut ni lire ni donner d'ordre. Chaque ordre porte le jeton que l'écran visé vient d'annoncer (il en change toutes les 45 secondes) : un message rejoué plus tard n'est pas obéi. Un écran n'ouvre que des adresses présentes à l'accueil (`REGIE.catalogue()`).

- Ordres compris par un écran (`{a:écran,j:jeton,c:…}`) : `montre` (`d` : dossier d'appli), `jeu` (`h` : adresse de la carte de l'accueil), `fin`, `touche` (`k` : commande du jeu), `qr` (`s` : secondes), `servi` (`p` : l'invité), `regl` (`muet`), `juke` (`v` : 1 pour montrer le juke-box au salon), `role` (`r`), `recharge`, `soiree` (changer de soirée), `vois` (`z` : la partie de l'écran dont on veut les commandes, à redire toutes les 5 secondes ; l'état porte alors `ui:{s,z,L}`), `agit` (`z`, `q:{i,k,n,r,v,e}` : appuyer sur une commande relevée), `clavier` (`k` : une touche), `mus` (`k` : `pause`, `suite` ou `vol` avec `v`). L'état porte aussi `mus` (la chanson, ce que ferait le bouton, le volume) quand l'écran tient le juke-box.
- Une autre page de l'hôte (un pilote, une ambiance) peut écouter les états et donner des ordres avec `REGIE.canal({code,k,g,surEtat,surOrdre})`, puis `R.ordre({...})`. Pour un nouvel ordre : une ligne dans `ordre()` de `ensemble.js`.
- Ce que la page dit à une appli : `{geogame:'montre'}`, `{geogame:'cache'}`, et au juke-box `{geogame:'prise',on:1,a:'nom du jeu'}` quand un jeu commence sur un des écrans (la musique se tait, puis reprend avec `on:0`).
- Ce qu'une appli en plein écran peut demander : `parent.postMessage({geogame:'regarde',s:12},location.origin)` passe devant 12 secondes si personne ne se sert de l'écran (20 s après le dernier geste, 25 s après une autre demande) ; avec `urgent:1` elle passe tout de suite et se renouvelle avant la fin pour rester ; `s:0` rend la place.
- Un jeu s'ouvre dans le cadre nommé `geogame-jeu` : `lib/salon.js` l'y laisse annoncer son code, et les téléphones le suivent comme d'habitude.
- Spotify se relie dans la fenêtre entière : depuis un cadre, l'accord ouvre la page de Spotify à la place de tout l'écran, puis la fenêtre revient d'elle-même aux écrans de la soirée (`ens_retour`, `lib/applis.js`).

**« J'ai soif ! »** remplace le bar : un bouton sur la page de la soirée du téléphone et dans la barre des applis (jamais pendant un jeu). L'appel part chiffré sur `jeuxausol-soiree-v1/<soirée>/s/<id>` ; chaque écran affiche un bandeau quelques secondes, l'écran du salon sonne et répond « vu », la télécommande garde la liste avec un bouton « Servi » qui prévient l'invité. Un appel par 30 secondes et par invité. Le bouton n'existe que si un écran de la soirée est ouvert (annonce sur `…/a/soif`).

Pour ajouter une appli : son dossier dans `DOSSIERS` et dans un rôle (`ensemble/ensemble.js`), son onglet dans `lib/applis.js`. Bancs (`ensemble/outils/`, site sur 8800, relais local sur 8899) : `tecrans.mjs` (un PC fixe, un portable, la télécommande et un invité, de bout en bout, avec le faux Spotify du juke-box), `tensemble.mjs` (le rôle `tout` : cadres, tour automatique, demandes de passer devant).

## Le démarrage guidé (demarrer/)

`demarrer/` s'ouvre sur chaque appareil de la maison, dans n'importe quel ordre. La première fois, l'appareil demande « Quel écran est-ce ? » et s'en souvient (`geogame_poste` dans localStorage). Un écran pas encore relié montre un QR code ; le téléphone de l'hôte le scanne une fois, avec son appareil photo ou avec « Ajouter un écran », et l'écran rejoint la même soirée que les autres. Ensuite chaque écran reprend son rôle tout seul (`ensemble/?r=…`) et le téléphone ouvre « Ma maison », puis la télécommande.

- **C'est l'ouverture de GeoBoum perso** : `menu.html`, ouvert par son icône, un favori ou son adresse, envoie ici (script en tête de page). Venu d'une autre page du site, ou avec `?catalogue`, il montre les jeux.
- La page range seulement ce que `ensemble/` et sa télécommande lisent déjà : l'ancienne méthode marche toujours. Un rôle changé dans `ensemble/` ou depuis la télécommande est retenu pour le démarrage suivant.
- Un écran qui avait sa propre soirée change de code en rejoignant la maison : la feuille des invités imprimée depuis cet écran est à refaire (le téléphone le dit).
- Le détail de la liaison est en tête de `demarrer/demarrer.js`. `?change` repose la question.
- Bancs : `node demarrer/outils/ouverture.mjs` (l'ouverture de GeoBoum perso) et `node demarrer/outils/banc.mjs` (site sur 8800, relais local sur 8899 ; `CAP=dossier` pour les captures, `PARTIE=viseur` pour l'appareil photo seul).

## Les alertes surprises

D'un coup, tous les écrans de la soirée et tous les téléphones des invités annoncent la même consigne, avec le son et les lumières. Trois alertes :

- **Le sol est en lave** : 5 secondes pour ne plus toucher le sol, on tient 10 secondes, puis le gage de ceux qui ont posé le pied.
- **Alerte générale de danse** : 60 secondes, six pas de danse de dix secondes montrés par des danseurs (dont un assis : chaque pas a sa version pour ceux qui ne se lèvent pas), puis le gage de ceux qui n'ont pas dansé.
- **Alerte chuchotement** : on ne parle plus qu'en chuchotant jusqu'à la sirène de fin, qui tombe sans prévenir au bout d'une à deux minutes et demie. L'alerte se réduit à un bandeau, l'écran reste visible derrière.

**Pour l'hôte.** Sur la télécommande (`ensemble/m.html`), rubrique « Les alertes surprises » : le bouton « Alerte ! » ouvre le choix (ou « Au hasard »), et pendant l'alerte « Arrêter l'alerte » ou « Sirène de fin maintenant ». « Des alertes au hasard pendant la soirée » en lance une toute seule environ toutes les 15, 30, 45 ou 60 minutes, parmi celles qu'on garde, jamais pendant un jeu, une annonce ou un vote du pilote automatique, la cérémonie des Oscars ou l'affichage du QR code, et s'éteint d'elle-même au bout de huit heures. Le son sort d'un seul écran, celui du salon : il faut y avoir cliqué une fois. Pour la danse, le volume du juke-box monte un peu, et si rien ne joue l'alerte met sa propre musique (réglage) ; pour le chuchotement il baisse, puis revient.

**Rien ne clignote.** Fondus d'au moins un quart de seconde, décors qui coulent lentement, au plus un battement par seconde ; côté lampes, c'est le programme du PC qui lisse tout. Le banc `PARTIE=eclats` filme chaque alerte et compte les sautes de clarté.

**Ajouter une alerte** : une entrée dans `LISTE`, en tête de `lib/alertes.js` (son nom, sa consigne, ses deux couleurs, son décor, l'ambiance des lampes, la suite de ses étapes : annonce, compte à rebours, minuteur, danse, bandeau, gage). Elle paraît toute seule sur la télécommande et dans le tirage au hasard. Les gages (`GAGES`, chacun avec la pose du mannequin qui l'illustre), les poses (`POSES`) et les pas de danse (`PAS`) sont dans le même fichier.

- `lib/alertes.js` : le catalogue et tout ce qui montre une alerte (décors en shaders, textes, minuteurs, mannequins, sons et musique fabriqués par Web Audio). Sert aux écrans, aux téléphones et à la télécommande.
- `ensemble/alertes.js` : sur chaque écran, greffé sur `ensemble.js` (`ENSEMBLE.greffe`) : lance l'alerte partout à la même heure, la rattrape sur un écran allumé en retard, prévient les téléphones (sujet `…/a/alerte`, chiffré avec la clé de la soirée), tient le son, le volume du juke-box et les lampes (un seul écran, le chef), et lance les alertes au hasard. Les ordres sont décrits en tête du fichier.
- `ensemble/alertes-tele.js` : la rubrique de la télécommande, greffée sur `tele.js` (`TELE`).
- `lib/applis.js` : le téléphone d'un invité charge `lib/alertes.js` à la première alerte et la montre par-dessus sa page (accueil du téléphone et applis de soirée ; pas pendant un jeu).

Banc (`ensemble/outils/talertes.mjs`, site sur 8800, relais local sur 8899) : PC du salon avec un faux Spotify, télé, vidéoprojecteur, télécommande et deux invités ; les trois alertes de bout en bout, l'arrêt, la sirène à la demande, le volume, les lampes, un écran allumé en retard, les alertes au hasard.
## La baguette magique
Les invités agitent leur téléphone comme une baguette et les écrans de la soirée obéissent, lampes comprises. Ce n'est pas une page à part : les sorts tombent sur « Les écrans de la soirée » (`ensemble/`). La carte de l'accueil (`baguette/`) y mène et ouvre la leçon des six gestes, avec un QR code.

| Sort | Geste | Ce qui arrive | Lampes |
|---|---|---|---|
| Patatrax | coup sec, de haut en bas | l'écran éclate, puis se répare à l'or | éclair, braise, or |
| Noctambulus | abaisser lentement | tout s'éteint, lucioles, une flamme rallume | éteintes six secondes |
| Toutvabienum | lever et tenir | rayons d'or ; range le sort en cours | or |
| Chlorofollum | un grand rond | le lierre pousse sur l'image | vertes |
| Tourneboulum | tourner comme une clé | ce que montre l'écran se retourne | violettes |
| Grelottus | secouer de côté | givre | bleu glacé |

- `lib/baguette.js` : le catalogue des sorts, leur dessin (toile WebGL posée sur la page, qui continue dessous), les sons, les croquis des gestes et la leçon. Mode d'emploi et marche à suivre pour ajouter un sort en tête du fichier.
- `baguette/gestes.js` : la reconnaissance des gestes, sans affichage. Tous les seuils sont dans `S` : c'est là qu'on adoucit un geste jugé trop difficile. `baguette/m.html`, `manette.js` : le téléphone.
- `ensemble/baguette.js` : les règles (un seul grand sort à la fois, sorts à plusieurs, repos, sommeil pendant un jeu, une alerte, les Oscars, le QR code et minuit) et le protocole. `ensemble/baguette-tele.js` : la rubrique de la télécommande (ranger les baguettes, tout arrêter, essayer un sort, sorts permis, repos, lampes).
- Images : baguettes Blender (`outils/baguettes.py` puis `images.py`), givre et lierre calculés (`outils/givre.py`, `outils/lierre.py`), carte d'accueil (`outils/apercu.mjs`).
- Bancs : `node baguette/outils/tgestes.mjs 500` (gestes simulés), `node baguette/outils/banc.mjs [sorts|regles|regie|sommeil]` (écrans, télécommande et téléphones, site sur 8800 et relais local sur 8899).
- Confort : aucun clignotement, une seule lueur à l'explosion, fondus d'au moins un quart de seconde sur les lampes.

## Minuit partout

À l'heure choisie, toute la maison bascule ensemble : une pastille « Minuit dans… » huit minutes avant, la dernière minute sur tous les écrans
(télé, écran du salon, image au sol) et sur les téléphones des invités, les dix dernières secondes en grand, puis le feu d'artifice partout,
avec le son sur un seul écran, la musique du juke-box qui se baisse puis revient, et les lampes qui suivent.

- **Le 31 décembre**, le rendez-vous de minuit se prend tout seul (à partir de midi) et le vœu est « Bonne année » avec l'année. Les autres soirs,
  on choisit l'heure et le message sur la télécommande, rubrique « Minuit partout ». « Répétition générale (2 min) » joue tout de suite la dernière
  minute et le feu d'artifice ; « Arrêter » coupe tout, partout.
- **L'heure exacte** : chaque appareil la demande au site (en-têtes de réponse) et se cale au dixième de seconde ; un appareil qui n'y arrive pas
  prend celle de l'écran qui tient le rendez-vous. L'horloge d'un appareil déréglé ne compte donc pas.
- **Confort** : aucun éclair. Les fondus durent au moins un quart de seconde et rien ne bat plus d'une fois par seconde, sur les écrans comme
  sur les lampes. À revérifier après toute retouche visuelle : `PARTIE=eclats node ensemble/outils/tminuit.mjs`.
- **Fichiers** : `lib/minuit.js` (heure exacte, déroulé, ciel et feu d'artifice en WebGL, sons fabriqués, vue des téléphones),
  `ensemble/minuit.js` (greffe des écrans : rendez-vous, chef, son, volume, lampes), `ensemble/minuit-tele.js` (rubrique de la télécommande).
  Le pilote automatique lui confie son rendez-vous de minuit. Mode d'emploi en tête de chaque fichier.
- **Banc** : `node ensemble/outils/tminuit.mjs` (site sur 8800, relais local sur 8899), `PARTIE=son` pour le niveau sonore.

## Les écrans se mettent à jour tout seuls

Une page restée ouverte garde le programme du moment où on l'a ouverte : si le site change entre-temps, cet écran n'a pas la nouveauté, et rien ne le dit (le 27/12, les alertes surprises passaient sur la télé mais pas sur l'écran du salon, ouvert avant leur mise en ligne). `ensemble/maj.js`, chargé par les écrans et par la télécommande, règle ça sans rien demander à ceux qui publient :

- chaque page note ce qu'elle fait tourner (sa propre adresse, ses scripts, ses feuilles de style, ceux des applis et des jeux de ses cadres), puis redemande ces fichiers au site toutes les dix minutes environ, et tout de suite quand un écran ou la télécommande vient d'arriver ;
- un écran en retard le dit dans son état (`maj:1`) et se recharge au premier moment calme : pas de jeu, pas d'alerte, pas de musique qui joue dessus, pas de QR code, pas d'annonce du pilote, pas d'Oscars devant, aucun réglage ouvert. Il garde son rôle ;
- la télécommande affiche une rubrique « Mise à jour » pour chaque écran en retard, avec le bouton « Mettre à jour maintenant ». Un écran d'avant `maj.js` (son état n'a pas `ve`) est rechargé par la télécommande elle-même, une fois, s'il est au calme. Elle se recharge aussi toute seule quand le site a changé ;
- en attendant, une alerte lancée avec un écran en retard prévient l'hôte, et le son passe par le meilleur écran qui connaît les alertes (la télé si le salon ne peut pas).

Rien à déclarer quand on ajoute un fichier, une appli ou un jeu. Ne sont pas suivies : les images et les données lues par programme. Banc : `ensemble/outils/tmaj.mjs` (un écran du salon resté sur l'ancienne version avec de la musique, la télé, la télécommande ; le site qui change en cours de soirée ; 49 contrôles).

## Le pilote automatique de la soirée

L'hôte donne l'heure de début et de fin, le nombre d'invités et l'ambiance : GeoBoum perso compose un programme, puis enchaîne tout seul les jeux, les pauses et la cérémonie. Tout se fait depuis la télécommande (`ensemble/m.html`, rubrique « Pilote automatique ») ; rien n'est ajouté à l'accueil.

**Régler.** Début, fin, invités, ambiance (posée, festive, déchaînée : elle règle la longueur des pauses, la part de jeux au sol et l'énergie des jeux), trois rendez-vous fixes à cocher (un repas sans jeu, le compte à rebours de minuit, la cérémonie des Oscars), la place des jeux au sol, le vote des invités, les jeux Spotify. Le programme composé se relit et se retouche : « Changer » un jeu, le « Retirer », « Mélanger » pour en tirer un autre. Une soirée déjà commencée repart de l'heure qu'il est.

**Un seul bloc au sol.** Le portable envoie son image sur la télé ou sur le vidéoprojecteur, jamais les deux : les jeux au sol sont regroupés (après le repas, après minuit ou au milieu de la soirée), encadrés par deux créneaux « Tu branches le vidéoprojecteur » et « Tu rebranches la télé » de huit minutes. À ce moment la télécommande vibre et le demande, l'écran du salon aussi ; « C'est prêt » fait passer l'image du portable de la télé au sol (ou l'inverse) sans recharger, « Pas encore » donne cinq minutes. Sans réponse, l'image bascule au bout du temps prévu. Si une télé et un vidéoprojecteur sont allumés en même temps (deux PC), aucun branchement n'est demandé.

**Pendant la soirée.** « Lancer le pilote » confie le programme à un écran, le chef : celui du salon de préférence, parce qu'il reste allumé (la télécommande, elle, peut s'endormir). Trois minutes avant chaque jeu (deux au sol), une annonce passe en grand sur tous les écrans puis en bandeau, un carillon sonne sur l'écran du salon, les téléphones des invités affichent le même bandeau. À l'heure, le jeu s'ouvre sur son écran, le pilote appuie lui-même sur « Lancer la partie », attend les joueurs d'un jeu à téléphones (chacun entre d'un appui sur son téléphone, comme d'habitude), reconnaît la fin de la partie, referme le jeu et rend l'écran aux applis. Un jeu n'est jamais coupé, sauf par minuit : si une partie dure, la suite glisse, un jeu qui ne tient plus avant le prochain rendez-vous est remplacé par un plus court ou passé, et les heures reviennent à celles du programme dès que le retard est résorbé. Les jeux sans fin (danse, esquive) sont arrêtés au bout de leur durée, après un mot « Dernière minute ! » dans un coin. Un jeu qui ne démarre pas (Spotify pas relié, personne ne l'a rejoint en quatre minutes) est signalé sur la télécommande et remplacé une fois.

**Le vote.** Pendant une pause d'au moins six minutes, les invités choisissent entre le jeu prévu et deux autres : une feuille à trois boutons s'ouvre sur les téléphones, les voix s'affichent sur les écrans, le vote ferme juste avant l'annonce. Égalité ou aucune voix : le jeu du programme reste.

**La main de l'hôte**, à tout moment sur la télécommande : « Lancer maintenant » (annonce de vingt secondes), « + 10 min », « Autre jeu », « Passer », « Terminer ce jeu » (deux appuis), « 5 min de plus » pour un jeu sans fin, « Pause » (plus rien ne se lance seul, la partie en cours continue), « Tout le programme », « Arrêter le pilote ». Lancer un jeu à la main depuis la liste des écrans reste possible.

Les fichiers :

- `ensemble/pilote-prog.js` : les fiches des jeux et la composition, sans navigateur (`PILOTE_PROG.compose`, `recale`, `autres`). **Pour ajouter un jeu au pilote : une ligne dans `FICHES`**, sous l'adresse de sa carte de l'accueil : lieu (`tele`, `sol`, `deux`), durée estimée, joueurs au moins, énergie, genre, drapeaux (`o` bon pour ouvrir, `g` grand jeu, `t` tard, `d` sans fin, `s` Spotify, `x` jamais choisi seul). Un jeu sans fiche reste lançable à la main.
- `ensemble/pilote.js`, sur chaque écran : ce qui s'affiche par-dessus tout (ordre `pvue`), le meneur de jeu de l'écran (ordres `pjeu`, `posc` pour les Oscars, `pfin`, `pplus`), et le chef (ordre `pilote`, programme rangé dans `geogame_pilote` : une page rechargée reprend où elle en était). L'écran dit où il en est dans son état : `pj` (ouvre, fiche, hall, jeu, fin, fini, echec), `spo` (Spotify relié), et pour le chef `pil` (le programme, le jeu en cours, le vote, la demande de branchement, les alertes).
- `ensemble/pilote-tele.js` : la rubrique de la télécommande. Elle ne fait que lire `pil` et envoyer des ordres ; si l'écran chef s'éteint, elle propose de reprendre le programme sur un autre écran.
- `lib/pilote-tel.js` : le bandeau et la feuille de vote des invités, chargés par `lib/applis.js` à la première annonce (`jeuxausol-soiree-v1/<soirée>/a/pilote`, chiffré avec la clé de la soirée ; réponses sur `…/v/<id>`).

Le pilote ne demande rien aux jeux : il lit ce qu'ils déclarent déjà. Un jeu au sol a une fiche et un bouton `#go` ou `#play` ; un jeu à téléphones déclare sa phase et son nombre de joueurs par `GEOGAME.salon` (gardés dans `GEOGAME.sal`) ; sinon le nom de la commande « la suite » suffit (`Lancer la partie`, `Commencer…` : on attend les joueurs ; `Rejouer`, `Nouvelle partie` : c'est fini). Un nouveau jeu qui suit ces usages (voir « Rythme commun ») est pilotable sans rien y ajouter.

Bancs (`ensemble/outils/`) : `tprog.mjs` (la composition et le recalage, sans navigateur, 1 372 contrôles), `tpilote.mjs` (une soirée en accéléré avec un PC fixe, un portable, la télécommande et deux invitées ; `COURT=1` : seulement les commandes de l’hôte ; `JEUX=1` : le pilote lance un par un tous les jeux de sa liste ; `OSCARS=1` : la cérémonie des Oscars menée de l’appel au palmarès ; `ENTRACTE=1` : un jeu qui repart de lui-même après sa fin est bien refermé).

## Le journal télévisé fou

Jeu à téléphones (`journal/`), de 2 à 12 joueurs (à un seul téléphone, la régie remplit le journal toute seule), pensé pour la télé ou le mur, personne à l'ordinateur. L'image est le plateau de « Télé Canapé », une chaîne inventée : un mur d'images, un bureau, un bandeau d'infos qui défile.

Chacun son tour présente le journal, debout à côté de l'écran, face aux autres. Son téléphone est son prompteur : une phrase à la fois, un gros bouton « Suite ». Avant chaque journal, une « conférence de rédaction » : les autres (la régie) changent les mots du journal depuis leur téléphone, sans se presser (pour chaque mot en jaune, quatre idées à toucher ou un mot à taper), puis touchent « J'ai fini ». Le journal démarre dès que toute la régie a fini, au plus tard au bout d'une minute trente (`T_REDAC`). Pendant le direct, plus personne n'écrit : on regarde le présentateur, et le téléphone ne sert plus qu'à signaler un rire. Chacun a aussi une carte de régie par journal, qui impose un ton de lecture à un sujet (« comme une sorcière », « très en colère »…). Le présentateur ne voit rien venir : son téléphone ne reçoit jamais plus loin que la phrase suivante.

Le duplex (à partir de trois joueurs, réglage « Duplex ») : dans chaque journal, un invité de la régie est le reporter d'un des sujets du milieu. Le présentateur lui passe l'antenne (« Notre reporter, Léa, est sur place, en direct de la cuisine… »), le téléphone du reporter devient son prompteur le temps de trois phrases, puis il rend l'antenne. Il ne connaît pas les mots changés dans son sujet, et les rires comptent contre lui comme contre un présentateur (10 points de prime s'il n'a pas ri). S'il ne répond pas ou s'en va, le présentateur reprend l'antenne depuis son téléphone et lit le sujet lui-même. Sur l'écran, la phrase s'écrit au fil de la lecture, les mots changés surlignés de la couleur de leur auteur.

Les grandes rubriques (réglage « Grandes rubriques » : une par journal, deux, ou aucune) sont jouées par les invités, tirés au sort parmi ceux qui sont le moins passés à l'antenne. Leur téléphone vibre, puis leur dit quoi lire, quoi improviser ou quoi mimer ; l'écran annonce pendant la conférence de rédaction qui passera où. Elles tournent toute la soirée sans se répéter :

- Le micro-trottoir (dès 2 joueurs) : une question du jour, puis des passants (une mamie très pressée, un robot en panne…) que les invités découvrent en les jouant.
- L'interview de l'expert (dès 2 joueurs) : un invité apprend en direct qu'il est la « référence mondiale de la chaussette » et répond à trois questions, avec un mot à placer choisi par la régie et un début de phrase pour ceux qui n'ont pas d'idée. Quarante secondes au plus par réponse, le présentateur peut couper.
- Le grand match (dès 3 joueurs) : le présentateur commente au ralenti une épreuve absurde, deux invités la miment sans un bruit.
- Le grand débat (dès 3 joueurs) : deux invités défendent chacun une idée indéfendable (28 secondes), s'affrontent avec une contrainte (en chuchotant, en chantant…), puis tous les autres votent sur leur téléphone.
- La météo à mimer clôt chaque journal : un pays en forme de chaussette, de canard ou de moustache, trois régions, et un temps à mimer en le lisant. Dès 4 joueurs un invité la présente, sinon c'est le présentateur.

Si un invité ne répond pas ou s'en va, le présentateur prend sa place. Points : 5 par phrase piégée lue sans rire et 10 de prime (micro-trottoir, météo), 10 par réponse ou plaidoirie sans rire, 15 pour les athlètes, 15 pour le vainqueur du débat (10 chacun en cas d'égalité). À un seul téléphone, il n'y a pas d'invité : reste la météo.

S'il rit, la régie touche « Il a ri ! » : il faut une voix jusqu'à deux farceurs, deux jusqu'à cinq, trois au-delà, dans les six secondes, et un seul fou rire compte par phrase. Points : au présentateur 5 par phrase piégée dite sans rire et 20 pour un journal entier sans fou rire ; aux farceurs 15 par fou rire sur leur mot et 10 par voix quand la pièce élit « la perle du journal » (à partir de trois téléphones). Après le dernier journal : palmarès, bêtisier de la soirée (les perles de chaque journal repassent une par une), puis prix de la soirée et gage au dernier.

Réglages (bouton « Réglages » de l'écran ou téléphone avant le premier journal) : nombre de journaux (chacun présente, 3 ou 5), journal de 4 ou de 3 sujets, lecture sur le téléphone ou sur l'écran (l'écran affiche alors la phrase entière d'un coup), grandes rubriques, duplex, musique. La touche → de l'ordinateur passe à la suite.

Fichiers (`journal/`) : `depeches.js` (tous les textes : 67 dépêches de trois phrases dont la page de pub, l'horoscope et la recette, les mots de rechange par famille, 28 tons de lecture, les phrases du duplex, le bandeau, 14 gages ; les règles d'écriture sont en tête du fichier, c'est le fichier à retoucher pour ajouter des sujets), `rubriques.js` (les textes des grandes rubriques et de la météo mimée), `ecran.js` (déroulé, points et dessin ; durées en tête du fichier), `sons.js`, `m.html` et `manette.js` (le téléphone), `img/` (le plateau calculé avec Blender : une image par groupe de lumières, que l'écran teinte selon la rubrique), `son/`, `outils/` (scripts du plateau et de la musique, banc de test : voir `outils/LISEZMOI.md`). Polices sous licence libre : `journal/polices/LICENCES.txt`. Tout est inventé : aucune vraie chaîne, aucune personne réelle.

## La boîte à rythmes

Jeu de musique à téléphones (`rythmes/`), de 1 à 12 joueurs, pour le mur, la télé ou le sol, personne à l'ordinateur. À l'écran, une grosse boîte à rythmes vue de dessus : douze pads, deux haut-parleurs, des vumètres. Chaque téléphone devient un micro : on enregistre un son avec sa bouche (« poum », « tchak », « tss », une note tenue, un cri, un slogan), la machine en fait un morceau d'une minute et quart, et le pad de chacun s'allume à sa couleur chaque fois que son son passe. On danse en suivant les consignes de l'écran, on tape ses pads sur son téléphone pendant « le bœuf », puis on vote pour le son le plus fou. Six styles (house, hip-hop, reggaeton, funk, rock de stade, disco) et six kits de sons (beatbox, la ferme, la cuisine, les monstres, les robots, la jungle) : le style et le kit changent à chaque morceau.

Déroulé d'un morceau : l'enregistrement (45 s au plus, l'écran reste muet pour que les micros n'entendent que les joueurs ; sur le téléphone : le bouton rouge, « Prêt… », « Vas-y ! », puis réécouter, refaire ou garder), le chargement, le morceau (le montage où les sons entrent un par un, le groove, le break, le drop, le bœuf, le final et la pose), le vote (22 s, le son choisi se fait réentendre). Après le dernier morceau, le disque d'or. Qui fait quoi : seul, on enregistre cinq sons ; à deux, trois chacun ; de trois à cinq, deux chacun ; à partir de six, un chacun. Un son qui manque est remplacé par un son d'usine. Boutons de l'écran : plein écran et son, passer (ou flèche droite), « Garder le morceau » (le morceau est recalculé et enregistré en fichier WAV sur l'ordinateur), réglages (nombre de morceaux, accompagnement de la machine : complet, léger ou voix seules ; morceaux longs, bœuf, temps d'enregistrement, nouvelle soirée).

Comment un son de bouche devient un instrument : le téléphone ne garde que le son lui-même (il mesure le bruit de la pièce et coupe le silence autour), l'écran le nettoie, le met au bon volume et, pour les sons chantés, trouve leur note pour les rejouer plus haut ou plus bas selon les accords. La machine ajoute un peu de salle, d'écho et un accompagnement discret (basse, nappe, piano) : sans lui, le morceau perd moins de deux décibels, ce sont bien les joueurs qu'on entend.

Les sons restent à la maison, comme les voix du karaoké des bruitages : liaison directe chiffrée entre le téléphone et l'écran, sinon relais public mais chiffré de bout en bout. Rien n'est écrit sur un serveur ; les prises vivent dans la mémoire de la page de l'écran.

Fichiers (`rythmes/`) : `morceaux.js` (les kits, les styles, les rythmes, les consignes de danse, la partition d'un morceau, le découpage d'une prise : le fichier à retoucher), `machine.js` (le son : nettoyage des prises, note, instruments, mixage, fichier WAV), `ecran.js` (déroulé et affichage ; durées en tête du fichier), `m.html` et `manette.js` (le téléphone), `voie.js` et `capte.js` (transport chiffré et micro, copies de ceux de `bruitages/`), `img/` (la machine, calculée avec Blender : l'image, les lueurs des douze pads, la feuille du QR code), `outils/` (script de l'image et bancs de test : voir `outils/LISEZMOI.md`). Polices sous licence libre : `rythmes/polices/LICENCES.txt`.

## Le karaoké des bruitages

Jeu de doublage à téléphones (`bruitages/`), de 1 à 12 joueurs, pour le mur ou la télé, personne à l'ordinateur. Un petit film muet d'une demi-minute passe à l'écran ; chaque téléphone devient un micro. Deux joueurs doublent les deux personnages (leurs répliques défilent en haut de l'écran, comme sur une bande de doublage, avec un ton imposé : « en chuchotant », « très en colère »…), les autres font les bruitages (trois pistes par film). Puis l'écran projette le film avec les voix et les bruits enregistrés, les bouches bougent sur la vraie voix, et chacun vote pour son coup de cœur. Pendant la projection, les téléphones envoient des réactions qui montent sur le film (rire, cœur, bravo, oh !). Six films : « Nuit de Noël au jardin » (deux bonshommes de neige), « L'école des fantômes » (un grenier), « Panne dans l'espace » (deux astronautes), « Pause café à l'usine » (deux robots), « Panique dans le bocal » (deux poissons rouges et un chat), « Duel au soleil » (deux cactus du Far West), chacun avec six ou sept dialogues écrits et une version libre où tout est à inventer. Une séance joue trois films à la suite et la suivante reprend aux trois autres.

Déroulé d'un film : la distribution (11 s, ou moins si tout le monde touche « Prêt »), « 3, 2, 1, action », la prise (l'écran reste muet pour que les micros n'entendent que les joueurs), « Coupez ! » le temps que les voix arrivent, la projection, les votes (20 s). Après le dernier film, le palmarès : les coups de cœur, et un trophée par joueur tiré de ses prises (« Pile à l'heure », « Voix de stentor », « Moulin à paroles », « Meilleur public »…). Une séance repart dès qu'un téléphone touche « Nouvelle séance ». Boutons de l'écran : plein écran et son, passer (ou flèche droite), réglages (nombre de films, rythme des films : tranquille par défaut, très tranquille ou rapide ; dialogues écrits, libres ou les deux, tons imposés, répétition à blanc, temps de lecture, nouvelle soirée).

Les voix restent à la maison : elles vont du téléphone à l'écran par une liaison directe chiffrée (WebRTC, `serveur/direct.js`) qui ne sort pas du réseau de la maison. Si cette liaison ne s'ouvre pas, elles passent par le relais public, mais chiffrées de bout en bout (clé ECDH échangée entre le téléphone et l'écran, AES-GCM) : le relais ne voit que du bruit. Rien n'est écrit sur un serveur ni gardé : les prises vivent dans la mémoire de la page de l'écran et disparaissent à la séance suivante ou quand on ferme la page.

Les prises : pendant le film, chaque téléphone enregistre, puis n'envoie que les tours de son joueur (une demi-seconde avant chaque réplique ou bruitage, un peu plus d'une demi-seconde après). Un joueur en retard ou qui déborde n'est pas coupé : l'extrait s'allonge tant qu'on l'entend, jusqu'à 3 secondes après la fin prévue (2,4 pour un bruitage), sans empiéter sur son tour suivant. Le téléphone ne vibre jamais pendant la prise (le vibreur s'entendrait dans le micro) ; une petite jauge montre que le micro entend. À la projection, les voix ne sont pas transformées : chaque extrait est nettoyé, monté au même niveau (un chuchotement ou un micro faible est amplifié, jusqu'à 40 fois) et rejoué au bon instant. Un extrait qui n'arrive pas repart tout seul, par le relais chiffré si la liaison directe ne répond pas ; s'il arrive pendant la projection, il entre dans le film en cours. Réglages en tête de `son.js` (force visée, amplification maximale) et dans `scenes.js` (`MARGE`, `QUEUE`).

Le rythme : les films sont écrits à un rythme serré, puis toutes leurs durées (image, répliques, bruits) sont multipliées par le réglage « Rythme des films » (1,3 par défaut, soit 37 secondes par film). Une réplique ne demande jamais plus de 11,5 lettres par seconde à ce rythme : `node outils/debit.mjs` le vérifie après chaque ajout de dialogue.

Fichiers (`bruitages/`) : `scenes.js` (les six films : instants des bruits et des répliques, dialogues, tons ; le fichier à retoucher pour ajouter un dialogue), `film.js` (l'animation de chaque film, par-dessus les images), `ecran.js` (déroulé et affichage ; durées en tête du fichier), `son.js` (nettoyage et mise à niveau des prises, ambiances, projection), `voie.js` (transport et chiffrement des voix), `capte.js` (le micro), `m.html` et `manette.js` (le téléphone), `img/` (décors et calques calculés avec Blender, un dossier par film), `outils/` (scripts des images et bancs de test : voir `outils/LISEZMOI.md`). Polices sous licence libre : `bruitages/polices/LICENCES.txt`.

## Le traducteur en direct

Jeu à téléphones (`traducteur/`), de 1 à 12 joueurs, pour le mur ou la télé, personne à l'ordinateur. L'image est la salle d'un grand sommet international inventé : un mur d'images en haut (tous les textes y sont), un pupitre à gauche, la cabine de l'interprète à droite. À chaque discours, un joueur fait le discours d'un invité de marque (« Son Excellence Borzig Kratchouk, ministre des Chaussettes dépareillées de la Zgorbie ») dans la langue de son pays, c'est-à-dire en charabia, et un autre le traduit phrase par phrase, très sérieusement. Tous deux se tiennent debout à côté de l'écran, le téléphone en main comme un micro.

Le public tend ses pièges avant le discours, jamais pendant : chaque téléphone du public choisit soit un mot à imposer à l'interprète (trois cartes, ou un mot tapé), soit une consigne pour celui qui parle (« Parle comme si tu avais très peur du plafond »), soit la fin du discours. Ce qui manque est complété par « le protocole ». Déroulé d'un discours : la préparation (45 s au plus, écourtée dès que tout le monde est prêt), l'hymne du pays, puis pour chaque phrase le discours (le pupitre s'allume, la consigne s'affiche, la phrase s'écrit sur le mur dans la langue du pays, au rythme de la voix) et sa traduction (la cabine s'allume, le mot imposé s'affiche en grand). Chacun passe la main avec le bouton de son téléphone ; une phrase dure 24 s au plus, une traduction 50 s. Pendant ce temps le public réagit (bravo, rire, photo : des flashs dans la salle). Puis le public note le discours et la traduction (de 1 à 5 étoiles) et tout le monde élit « le moment culte ». « Le journal du soir » le rediffuse alors, façon reportage : la phrase d'origine en entier, puis sa traduction, sans aucun effet sur les voix (on doit comprendre chaque mot), avec un gros titre fabriqué à partir du mot imposé. À la fin : palmarès, distinctions (Micro d'or, Casque d'or, Moulin à paroles…) et gage pour le dernier.

Points : la moyenne des étoiles × 20 pour chacun des deux, et 15 points pour l'auteur du mot et pour l'auteur de la consigne du moment culte. Les rôles tournent dans l'ordre d'arrivée ; à un seul téléphone, on parle puis on se traduit soi-même ; à deux, pas de vote. Un téléphone sans micro joue quand même (l'écran invente alors la transcription), mais sa voix ne passe pas au journal. Réglages (bouton « Réglages » de l'écran) : nombre de discours (chacun son tour, 3, 4 ou 6), phrases par discours (3 à 6), mots imposés, consignes, rediffusion au journal, temps de préparation.

Les voix restent à la maison, comme dans le karaoké des bruitages : le téléphone n'enregistre que pendant le tour de parole de son propriétaire (voyant rouge), et la prise va à l'écran par une liaison directe chiffrée (WebRTC) ou, à défaut, par le relais public mais chiffrée de bout en bout (`voie.js`). Elle n'est gardée que dans la mémoire de la page, le temps du discours. Pendant qu'on parle, le téléphone compte les syllabes et n'envoie que ce nombre : l'écran en fait la transcription dans la langue du pays, syllabe par syllabe.

Pour qu'aucune prise ne se perde avec de vrais téléphones : le volume est rattrapé sur le téléphone avant l'envoi (un micro faible donne une voix aussi forte qu'un autre), une prise restée sans accusé de réception repart, par le relais si la liaison directe se tait, et par le relais seuls les morceaux manquants sont renvoyés ; le journal attend quelques secondes de plus une voix encore en route. Si le micro d'un téléphone s'endort (appel, mise en veille), il est relancé tout seul, et sinon un bandeau rouge propose de le réveiller d'un appui. Si le micro n'entend aucune syllabe, l'écran écrit la phrase lui-même.

Tout est inventé, et doit le rester puisque le site est public : quatorze pays (la Zgorbie, le Royaume de Loulilou, les Îles Klaktok…), chacun avec sa langue fabriquée (ses syllabes, sa ponctuation, un conseil pour la parler), son drapeau dessiné par le code, son hymne ; aucun vrai pays, aucune vraie langue, aucune personne réelle.

Fichiers (`traducteur/`) : `sommet.js` (tous les textes : pays et langues, 72 invités, 76 consignes, 16 fins de discours, 180 mots à imposer, titres du journal, gages ; les règles d'écriture sont en tête du fichier, c'est le fichier à retoucher), `ecran.js` (déroulé, points et dessin ; durées en tête du fichier), `son.js` (hymnes, applaudissements, indicatif, nettoyage et rediffusion des prises : tout est fabriqué par le navigateur), `voie.js` et `capte.js` (transport des voix et micro), `m.html` et `manette.js` (le téléphone), `img/` (la salle, calculée avec Blender, une image par lumière), `outils/` (scripts des images et banc d'essai, voir `outils/LISEZMOI.md`). Sujet MQTT `jeuxausol-traducteur-v1/`, réglages gardés dans `tr_reg`.

## Le répondeur catastrophe

Jeu à téléphones (`repondeur/`), de 1 à 12 joueurs, pour le mur ou la télé (le sol convient aussi), personne à l'ordinateur. À chaque manche, tout le monde appelle la même personne pour se faire pardonner la même bêtise (« Mamie Huguette : avoir oublié son anniversaire, pour la troisième année de suite »). Chaque téléphone donne trois mots à glisser dans le message, par exemple « chameau, notaire, raclette ». Ça sonne, l'annonce du répondeur s'affiche, et après le bip chacun laisse son message dans son téléphone, tous en même temps. Puis le vieux répondeur à cassette repasse les messages un par un : ceux qui écoutent touchent sur leur téléphone les mots qu'ils entendent, et la salle vote pour l'excuse qu'elle accepte.

Quatre niveaux, qui montent d'un cran à chaque manche (réglage « Niveau de départ ») : trois mots ; trois mots et un ton imposé (« en chuchotant », « comme un commentateur de foot »…) ; un mot tordu parmi les trois ; un mot tordu et un ton imposé. Les messages repassent tels quels, pour qu'on comprenne chaque mot ; le réglage « Le répondeur déforme les voix » (Non par défaut) ajoute aux niveaux 3 et 4 les caprices de la bande (elle s'emballe, les piles sont à plat, écho). Points : 10 par mot entendu par au moins 40 % de ceux qui écoutent, 20 de plus pour les trois, 30 par voix. À la fin, on réécoute le message préféré de la soirée, puis le palmarès et un gage pour le dernier (à partir de trois joueurs).

Déroulé d'une manche : l'annonce du niveau, la situation et les trois mots (22 s, ou moins si tout le monde touche « Je suis prêt »), la sonnerie et le bip, l'enregistrement (15, 20 ou 30 s ; « J'ai fini, je raccroche » l'écourte ; l'écran reste muet pour que les micros n'entendent que les joueurs), l'écoute, le vote (dès trois joueurs et deux messages), le verdict. Chacun laisse le même nombre de messages : au plus 3 à 6 par manche selon le réglage, les autres écoutent et passent à la manche suivante. Boutons de l'écran : plein écran et son, passer (ou flèche droite), réglages (durée du message, longueur de la partie, messages par manche, voix déformées, temps de lecture, nouvelle soirée).

Les voix restent à la maison, comme dans le karaoké des bruitages : liaison directe chiffrée entre le téléphone et l'écran (WebRTC), sinon relais public mais chiffré de bout en bout (ECDH puis AES-GCM). Le micro tourne dès la sonnerie, mais seul ce qui suit le bip est gardé et envoyé ; rien n'est écrit sur un serveur, les messages vivent dans la mémoire de la page de l'écran jusqu'à la partie suivante. Aucune voix de synthèse : le répondeur ne fait que des sonneries, des bips et des bruits de cassette.

Pour qu'aucun message ne se perde : le micro du téléphone règle lui-même son volume, et l'écran remet toutes les voix au même niveau (réglé sur le niveau habituel de la voix, pas sur son éclat le plus fort ; un passage dit tout bas est remonté, rien n'est coupé à l'intérieur du message, et seul un vrai silence compte pour un message vide). Le téléphone renvoie son message toutes les 2,6 secondes, dix fois au plus, jusqu'à l'accusé de réception, en alternant liaison directe et relais ; par le relais le message est chiffré une seule fois, pour que les morceaux d'un renvoi comblent ceux qui manquaient. L'écran fait d'abord écouter les messages arrivés et garde pour la fin ceux qui sont encore en route. Si la liaison flanche pendant qu'on parle, le téléphone continue d'enregistrer et envoie le message à son retour. Le téléphone ne vibre jamais pendant l'enregistrement.

Fichiers (`repondeur/`) : `textes.js` (68 situations avec l'annonce du répondeur, 218 mots et 50 mots tordus en cinq familles, 32 tons, les caprices de la bande, les tampons, 16 gages ; les règles d'écriture sont en tête du fichier, c'est le fichier à retoucher), `ecran.js` (déroulé, points et dessin ; durées en tête du fichier), `son.js` (nettoyage et mise à niveau des messages, sonneries, bande déformée si on la demande), `voie.js` et `capte.js` (transport chiffré des voix et micro, repris de `bruitages/`), `m.html` et `manette.js` (le téléphone), `img/` (l'entrée et le répondeur calculés avec Blender : deux vues et six images de la cassette qui tourne ; `reperes.js` donne la place de l'afficheur et des voyants, allumés par le code), `outils/` (scène Blender, vérification des textes, banc de test : voir `outils/LISEZMOI.md`). Polices sous licence libre : `repondeur/polices/LICENCES.txt`. Tout est inventé : aucune personne réelle, aucune marque.

## L'image cachée

Jeu à téléphones (`cachee/`), de 1 à 12 joueurs, 7 à 15 minutes, chacun pour soi, personne à l'ordinateur. Pensé d'abord pour une télé ou un mur (« Image au mur ou sur une télé » dans l'accueil), il marche aussi au sol, avec un rappel retourné en bas de l'image. L'écran est un grand mur d'images dans une salle sombre ; chaque téléphone est un buzzer.

Une photo est cachée et se dévoile peu à peu, pendant qu'une cagnotte fond de 1 000 à 100 points (36 secondes pour tout dévoiler). Le premier qui buzze fige l'image : six réponses s'affichent sur son téléphone, à lui seul, et il a 9 secondes. Juste, il empoche la cagnotte du moment où il a buzzé. Faux, ou sans réponse, il en perd la moitié et ne peut plus buzzer sur cette photo ; sa mauvaise réponse s'affiche barrée, et la photo repart. Les scores peuvent passer sous zéro.

- **Tu y crois ?** Pendant que quelqu'un a la main, tous les autres (même ceux qui sont hors jeu) parient sur lui : « J'y crois » ou « Pas du tout ». Bien deviné : 50 points. Mal deviné : rien de perdu.
- **Moitié-moitié** : une fois par partie, celui qui a la main peut faire enlever trois mauvaises réponses.
- Six manches, six façons de dévoiler : **Case par case** (54 cases numérotées qui se retournent, les plus loin du sujet d'abord), **Gros pixels** (de 5 à 140 carrés de large), **Zoom arrière** (on part d'un détail grossi 13 fois), **Puzzle en vrac** (54 pièces mélangées qui se rangent), **Lampe torche** (un rond de lumière se promène dans le noir et se rapproche du sujet), puis la finale, **Le sprint** : la photo sort du flou sans jamais s'arrêter, chacun buzze et répond pour soi, une seule fois, et tout est payé à la fin de la photo (juste : cagnotte doublée ; faux ou pas de réponse : cagnotte perdue).
- Aucun arbitre : départ dès que tout le monde a touché « Je suis prêt », étape suivante dès que tout le monde a touché « Suite » (sinon au bout de quelques secondes), classement après chaque manche, palmarès (Œil de lynx, Flair d'or, Gâchette facile, Fin parieur, Roi du sprint), gage pour le dernier, nouvelle partie d'un seul appui sur un téléphone. Arrivées et départs possibles en cours de route : un retardataire entre avec le score du dernier.
- Buzzer juste : chaque téléphone cale son horloge sur celle de l'écran et envoie l'heure de son appui. L'écran attend un tiers de seconde les appuis encore en route et donne la main au plus tôt ; un relais lent ne fait pas perdre la main.
- Les photos déjà vues ne reviennent qu'une fois la réserve presque épuisée (localStorage `ic_vus`).

Boutons de l'écran, aussi réglables depuis les téléphones : manche de départ, partie (express 2 photos par manche, normale 3, grand soir 4), photos (faciles, mélangées, corsées). Touches : → passe à la suite, ← revient au début de la manche avec d'autres photos.

Les 259 photos (`cachee/photos/`, 960 × 640, WebP) viennent de Flickr par le jeu de données Open Images, toutes sous licence CC BY 2.0. Elles ont été choisies et relues une par une : sujet reconnaissable sans légende, pas de marque ni de filigrane en vue, rien qui ne convienne pas à une soirée en famille. Le nom de l'auteur s'affiche sous chaque photo dévoilée ; la liste complète est dans `cachee/photos/AUTEURS.md`. Ces photos gardent leur licence : voir `CREDITS.md`.

Fichiers (`cachee/`) : `photos.js` (la liste : fichier, réponse, rayon, niveau de 1 à 3, cadre du sujet, auteur ; fabriquée par `outils/photos/export.py`), `leurres.js` (les fausses réponses : familles de mots, mots trop proches à ne jamais proposer ensemble, listes sur mesure, et les 14 gages ; c'est le fichier à retoucher pour les textes), `ecran.js` (déroulé, relais, les six effets, affichage ; réglages en tête : `MANCHES`, `DUREES`, `NIVEAUX`, `POT0`, `POT1`, `PARI`, `D_REV`, `D_SPRINT`, `T_…`), `sons.js` et `son/` (musique et bruitages composés par `outils/musique.py`, douze buzzers fabriqués par le navigateur), `m.html` et `manette.js` (le téléphone), `polices/` (Outfit). Sujet des relais : `jeuxausol-cachee-v1/`.

Bancs (`cachee/outils/`, voir `LISEZMOI.md`) : `verif.mjs` (les données : chaque photo a son fichier, sa famille et cinq fausses réponses sans piège), `regles.mjs` (79 contrôles des règles, horloge tenue à la main), `tel.mjs` (une partie entière avec de vraies pages téléphone jouées par des robots), `cap.mjs` (captures de chaque moment, au mur ou au sol).

Jamais essayé avec de vrais téléphones ni sur une vraie télé ; les sons n'ont pas été écoutés à l'oreille ; la difficulté des photos et le rythme restent à juger avec de vrais joueurs.


## Le défi Geopix

Jeu à téléphones (`punaise/`), de 1 à 12 joueurs, 8 à 15 minutes, chacun pour soi, personne à l'ordinateur. Un clin d'œil à Geopix, le blog de géographie : on joue et on apprend quelque chose à chaque question. Pensé pour une télé ou un mur ; une tablette posée au milieu de la table sert aussi d'écran pour 2 à 4 joueurs.

L'écran montre une grande carte en relief et une question (« Où est le Mont-Saint-Michel ? », « Où passe la Loire ? », « Où sont les Alpes ? »). Chacun pose sa punaise sur la carte de son téléphone ou de sa tablette : on touche, on glisse le doigt pour viser, une loupe montre la pointe. « Stop ! » : la nuit tombe sur l'écran, un projecteur cherche, la réponse s'allume, puis les punaises tombent sur la carte, de la plus lointaine à la plus proche, et la caméra plonge sur les meilleures. Ensuite vient « Le savais-tu ? », avec une anecdote et une vue du ciel.

- **Les points** : 100 dans le mille (à moins de 15 km d'un lieu en France, 50 km en Europe), puis de moins en moins quand on s'éloigne ; pour un fleuve on compte la distance à son cours, pour une région il suffit d'être dedans. Le plus près gagne 20 points de plus. Barèmes dans `punaise/regles.js`.
- **Le joker** : une fois par partie, chacun peut doubler ses points sur la question de son choix, avant le « Stop ! ».
- **Trois manches** : France, Europe, puis une finale sur les deux cartes (ou une seule carte, au choix). **Surprises** : une question carte à l'envers, une question de nuit où il ne reste que les lumières des villes, et la dernière question qui compte double.
- Les 392 questions et leurs anecdotes sont celles de La France géante et de L'Europe géante (`france/questions.js`, `europe/questions.js`), tirées selon le public choisi (Famille, Enfants avec un barème plus large, Experts avec un barème plus serré). Celles déjà vues ne reviennent qu'une fois la réserve épuisée.
- Aucun arbitre : départ dès que tout le monde a touché « Je suis prêt », suite dès que tout le monde a touché « Suite », classement après chaque manche, podium, récompenses (Dans le mille, La punaise d'or, Le grand égaré, Le marin d'eau douce), gage pour le dernier, nouvelle partie depuis un téléphone. Dans le salon, on s'entraîne : la punaise d'essai de chacun apparaît sur la grande carte.

Boutons de l'écran : cartes (France et Europe, France, Europe), partie (Express 9 questions, Normale 12, Grand soir 15), pour qui, temps par question (20, 30, 45 ou 15 secondes), surprises, son. Les trois premiers se règlent aussi depuis un téléphone. Touches : → passe à la suite.

L'allure (couleurs, polices, boutons, pastilles des joueurs) suit le style commun GeoBoum et tient dans un seul fichier, `punaise/habillage.css`. Détails et bancs d'essai : `punaise/LISEZMOI.md`.

## Le bazar de minuit

Jeu à téléphones (`bazar/`), de 1 à 12 joueurs, chacun pour soi, pour le mur ou la télé (au sol, un rappel retourné s'affiche en bas), personne à l'ordinateur. L'image est une boutique de nuit : boiseries sombres, rideau de velours, caisse enregistreuse en laiton, gramophone, et un présentoir sous un projecteur où arrivent un par un de vrais produits de tous les jours (un kilo de tomates, une douzaine d'huîtres, un litre de gazole, une heure de plombier, un demi au café…). Tous les textes sont en haut de l'image. Le but : donner le prix le plus proche, sans jamais dépasser le vrai.

Les prix sont vrais : ce sont les prix moyens relevés en France par l'Insee (« Prix moyens de vente de détail », séries mensuelles), rangés dans `bazar/prix.js` avec le mois du relevé, que le jeu affiche. Les 47 produits sont dessinés pour le jeu, sans marque ni photo du commerce, et leur nom dit toujours la quantité du relevé (un kilo, une pièce, un litre, une heure). Pour mettre les prix à jour : `python3 bazar/outils/prix.py` réécrit `prix.js` avec le dernier mois publié (l'Insee publie vers le 15 de chaque mois). Un produit sans prix ce mois-là, un produit de saison par exemple, ne sort pas.

Cinq manches, toujours dans cet ordre :

- **Au jugé** : un produit, sa fourchette de prix, 26 secondes pour taper un prix, avec les centimes, sur le pavé du téléphone. Plus on est près, plus on marque (20 à 80 points, 40 de plus pour le plus près, 200 pour le prix pile ou presque : à 2 % près). Trop cher : zéro.
- **Plus cher, moins cher** : il faut trouver le prix à l'euro près (seuls les produits d'au moins dix euros sortent ici). À chaque essai, le téléphone répond tout de suite « plus cher » ou « moins cher ». 40 secondes ; plus on trouve vite, plus on marque (60 à 120 points, 30 de plus pour le premier), et ceux qui ne trouvent pas gardent quelques points s'ils sont tout près.
- **Les étiquettes envolées** : quatre produits, quatre étiquettes, à remettre ensemble sur le téléphone (30 points par étiquette bien placée, 40 de plus pour le sans-faute).
- **Les soldes de minuit** : le prix affiché dégringole pendant 16 secondes. On touche « J'achète ! » dès qu'on pense qu'il est passé sous le vrai prix. Trop tôt : on a payé trop cher, zéro point. Plus on attend, moins l'affaire rapporte (20 à 100 points, 40 de plus pour la meilleure affaire).
- **Le grand lot** : cinq produits sur le comptoir, dont quatre déjà vus dans la soirée. Un seul prix pour le tout, sans dépasser ; la caisse imprime le ticket ligne par ligne (40 à 200 points, 100 de plus pour le plus près, 400 pour le total pile ou presque).

Personne ne voit ses points avant que le vrai prix ne tombe à l'écran : ni l'écran ni les téléphones ne disent rien pendant le suspense. Entre deux manches, le classement ; à la fin, le gagnant « remporte le grand lot » et le dernier tire un gage. Un produit garde son vrai prix d'une partie à l'autre ; seule la fourchette affichée change, et les produits qu'on n'a pas vus depuis le plus longtemps sortent d'abord.

Réglages (sur l'écran ou sur n'importe quel téléphone avant le départ) : la manche de départ, et la longueur de la partie (express, normale, grand soir : de 5 à 12 minutes). Touche → pour lancer ou passer à la suite, ← pour revenir à la manche précédente. On peut arriver ou partir en cours de partie.

La boutique, les manches, les notices et les gages sont inventés. Le jeu n'emprunte ni le nom, ni les épreuves, ni la musique d'une émission existante, et doit rester ainsi puisque le site est public. La première version vendait 56 objets absurdes à prix inventés ; ils ont été remplacés par les vrais produits le 26 décembre 2026 et restent dans l'historique du dépôt.

Fichiers (`bazar/`) : `catalogue.js` (les 47 produits avec leur notice et le numéro de leur série Insee, les phrases de la boutique, 24 gages : c'est le fichier à retoucher), `prix.js` (les prix, fabriqué par `outils/prix.py`), `ecran.js` (déroulé, barèmes et dessin ; durées en tête du fichier ; tous les montants y sont en centimes), `boutique.js` (le décor : quatre images de lumière mélangées en direct, le produit détouré posé dessus), `sons.js`, `m.html` et `manette.js` (le téléphone), `img/` (la boutique et les produits, calculés avec Blender), `son/` (six musiques et dix-neuf bruitages composés pour le jeu), `polices/`, `outils/` (scripts des prix, des images, de la musique et bancs d'essai, voir `outils/LISEZMOI.md`). Sujet MQTT `jeuxausol-bazar-v1/`, réglages gardés dans `bz_manche` et `bz_duree`.

## Le sondage en or massif

Jeu télévisé à téléphones (`sondage/`), de 1 à 12 joueurs en deux équipes, 12 à 25 minutes, personne à l'ordinateur. Pensé d'abord pour une télé ou un mur, il marche aussi au sol (la question est alors rappelée, retournée, en bas de l'image). L'écran est un plateau de music-hall noir et or, calculé avec Blender puis éclairé en direct ; le tableau est fait de vrais lingots en 3D, gravés, qui tombent en place, se retournent, virent au plomb ou ternissent.

Le principe : le sondage, ce sont les invités. À chaque manche, tout le monde répond d'abord en secret sur son téléphone à une question (« Un objet qu'on perd tout le temps », jusqu'à trois réponses, chacun pour soi). Le tableau garde les réponses que plusieurs invités ont données, de quatre à six lingots : une réponse vaut autant de lingots que d'invités qui l'ont écrite. Puis les deux équipes, les Rubis et les Saphirs, proposent à tour de rôle. Une seule personne tape, « la voix » de l'équipe, qui change à chaque tour ; les autres lui soufflent à voix haute. Bonne réponse : le lingot se retourne et l'équipe l'empoche. Mauvaise réponse : un plomb, et au troisième l'équipe a fini sa manche. Chacun revoit ses propres réponses au sondage sur son téléphone : toute la question est de savoir si les autres ont pensé pareil.

Le jeu regroupe ce que tapent les invités (« tel », « mon portable » et « smartphone » vont ensemble) grâce aux réponses attendues de `questions.js`, mais une réponse imprévue entre aussi au tableau dès que deux invités l'ont écrite. Les réponses que personne d'autre n'a données sont montrées à la fin de la manche (« Ils étaient seuls à y penser »). À moins de six invités, un public de la régie, inventé, complète le sondage ; une équipe sans joueur est tenue par « La Régie ». On peut donc jouer seul, mais le jeu est fait pour être nombreux.

Les manches montent : lingots simples, puis doubles, puis triples. Dans la manche du « lingot piégé », la réponse n° 1 du sondage est piégée : l'équipe qui la propose perd ses gains de la manche. La finale, « La minute d'or », pose cinq questions éclair : un seul mot chacun, sans se parler, et il faut écrire ce que la majorité va écrire ; chaque équipe gagne des lingots selon la part de ses joueurs dans la majorité. À la fin : l'équipe gagnante, des prix individuels gravés sur des lingots (L'esprit de la salle, Le nez creux, L'électron libre, La voix du peuple, Le plombier) et un gage pour les perdants. Les téléphones relancent une partie.

Réglages (sur les téléphones avant le départ, ou boutons de l'écran) : partie courte, normale ou grande soirée (trois, quatre ou six manches), questions tout public, soirée ou mélange, rythme rapide, normal ou tranquille. La touche → de l'ordinateur passe l'étape en cours.

Fichiers (`sondage/`) : `questions.js` (50 questions de sondage avec leurs réponses attendues, 42 questions éclair, 16 gages ; mode d'emploi en tête, c'est le fichier des textes), `moteur.js` (regroupement des réponses, tableau, jugement d'une proposition, public de la régie), `ecran.js` (déroulé, relais, affichage ; réglages en tête : `DUREES`, `THEMES`, `RYTHMES`, `T_…`), `decor.js` (plateau, lumières, lingots), `sons.js`, `m.html` et `manette.js` (le téléphone), `img/`, `son/`, `outils/` (décor Blender, musique, bancs : voir `outils/LISEZMOI.md`). Ce qui vient d'ailleurs : `sondage/LICENCES.txt`.

## Les lumières de la maison

Les lampes Philips Hue (par le pont Hue) et les ampoules et rubans Tuya / Smart Life suivent les jeux et la musique. Un navigateur ne peut parler ni au pont (certificat fait maison) ni aux ampoules Tuya (protocole local sans rapport avec le web) : un petit programme, installé sur le PC fixe, s'en charge. Tout se règle sur la page `lumieres/` du site (lien « Lumières » en haut de l'accueil).

**Confort.** Le programme lisse tout ce que demandent les écrans : rien ne clignote vite. Avec le « mode vif », réglage de base depuis le 27/12 (choix de Geoffrey : « il faut que ça impressionne »), une lampe fait au plus un aller-retour marqué toutes les 0,7 seconde ; sans lui, un par seconde avec des fondus d'un quart de seconde au moins ; un rouge vif garde toujours sa seconde entière, et le « mode calme » retire toute pulsation. Ces limites suivent le critère 2.3.1 des règles d'accessibilité WCAG (pas plus de trois éclairs par seconde), avec de la marge. Elles sont dans `lumieres/programme/geolum/moteur.py` et ne doivent pas être assouplies. Quand plus aucun écran ne joue, les lampes reprennent leur état d'avant.

**Installer** (une fois, sous Windows) : télécharger `geogame-lumieres.zip` depuis la page, l'extraire, double-cliquer sur `lancer.bat`. Il installe Python et les bibliothèques, lance le programme et ouvre la page des lumières avec la clé du programme dans l'ancre du lien (`#l=…`). La page fait le reste : chercher le pont et appuyer sur son bouton, choisir les lampes, et pour Tuya suivre les étapes qui donnent les clés des ampoules (compte gratuit sur la plateforme Tuya, un quart d'heure). `avec-windows.bat` lance le programme à chaque démarrage. Les réglages et les clés restent dans `%APPDATA%\GeogameLumieres\reglages.json`, **jamais dans le dépôt**.

**Les autres écrans** (PC portable, tablette) : sur la page, « Relier un autre écran » donne un code à dix lettres valable dix minutes, ou un QR code. Sans la clé des lumières, un écran ne dit rien aux lampes et n'ouvre aucune liaison.

**Ce qu'un jeu peut dire** (`lib/lumieres.js`, chargé par `lib/app.js` sur toutes les pages d'écran ; mode d'emploi en tête du fichier). Chaque page a déjà son ambiance, d'après son dossier (table `PAGES`, à compléter pour un nouveau jeu). Un jeu peut en plus appeler, toujours sous la forme `window.LUM&&LUM.…` :

- `LUM.ambiance('lave')` ou `LUM.ambiance({c:['#ff7a00','#ffd23f'],l:.7,m:'derive',p:12})` : une ambiance du catalogue, ou la sienne ; `LUM.auto()` revient à celle de la page ;
- `LUM.signe('gagne')` : un court moment (gagne, bravo, perdu, erreur, alerte, boum, buzz, depart, noir, suspense, minuit), puis retour à l'ambiance ;
- mouvements d'une ambiance : `fixe`, `derive`, `respire`, `feu`, `musique` (un pas de couleur par battement ; `u:1` : toutes les lampes ensemble), `vague` (une crête de lumière court d'une lampe à l'autre) ;
- `LUM.musique(urlPochette,joue)` : les couleurs de la pochette (le juke-box) ; `LUM.tempo(bpm)` : le jeu joue sa propre musique.

Déjà branchés : 1, 2, 3 soleil (vert, orange, rouge), La bombe à désamorcer, Le monstre qui dort, Le grand plateau télé (éclairage du plateau), Les chaises musicales (la musique s'arrête) et le juke-box (pochette). Les autres jeux ont l'ambiance de leur page.

**La liaison** passe par les relais MQTT, sur `jeuxausol-lumieres-v1/<condensé de la clé>/` : `c` les écrans (ambiance redite toutes les 5 secondes, signes), `q` les questions de la page, `e` l'état détaillé et les réponses du programme, `p` sa présence. Tout est chiffré de bout en bout (AES-GCM, clé dérivée de la clé des lumières) ; la clé ne voyage que dans l'ancre d'un lien ou par le code de liaison.

Fichiers : `lumieres/index.html`, `page.js`, `page.css` (la page) ; `lumieres/programme/` (le programme : `lumieres.py`, `lancer.bat`, et `geolum/` avec `moteur.py` le moteur et son garde-fou, `hue.py`, `tuya.py`, `son.py` l'écoute de la musique du PC, `relais.py`, `service.py`). Après toute retouche du programme : `python lumieres/outils/paquet.py` refait `geogame-lumieres.zip`.

**Les ambiances de la soirée** : la page en propose une trentaine, rangées par énergie. Lancée là, une ambiance est tenue par le programme lui-même (question `ambiance`, rang 4, devant les jeux) jusqu'à « Revenir à l'automatique », même page fermée.

**Trouver les lampes Tuya** : le programme écoute d'abord leurs annonces (UDP). Si le pare-feu de Windows les retient, il frappe lui-même aux portes de la maison (TCP 6668, `cherche_par_porte`) et reconnaît chaque lampe à sa clé ; il recommence tout seul quand une lampe choisie ne répond plus (adresse changée). Le pilotage simple (mode couleur) est le réglage de base ; le fondu du mode « musique », que beaucoup de rubans ignorent, se demande lampe par lampe.

**En cas de panne** : le programme tient un journal (`geolum/journal.py` : relais, ambiances reçues, prise des lampes, réponses du pont et des ampoules, sans aucune clé), affiché dans sa fenêtre et rendu par le bouton « Diagnostic » en bas de la page, avec ce que l'écran sait de sa liaison (`LUM.diagnostic()`). La page annonce une version plus récente du programme quand celle qui tourne est plus ancienne que `VERSION_PROGRAMME` (`page.js`, à avancer avec `VERSION` dans `geolum/__init__.py`).

Bancs (`lumieres/outils/`, sans vraies lampes) : `thue.py` (faux pont Hue), `ttuya.py` (fausses ampoules), `tmoteur.py` (garde-fou), `tson.py` (rythme), `tbout.py` (programme entier). Dans un navigateur, avec le relais local (8899), le site (8800) et la salle d'essai `salle.py` : `tpage.mjs` (la page, salle neuve) et `tjeux.mjs` (les jeux, `salle.py --relie`).

## Le fantôme de la maison

Un jeu coopératif à téléphones qui se joue sur plusieurs écrans à la fois (`fantome/`), de 1 à 12 joueurs, 5 à 9 minutes, personne à l'ordinateur. Chaque écran de la maison montre une pièce d'un manoir hanté, la nuit : le salon, la bibliothèque et la chambre sur les écrans au mur (télé, écran du PC, tablette), la cave vue de dessus sur l'image au sol. Cinq fantômes à mettre en bocal avant minuit. Le jeu reste complet avec un seul écran : le fantôme change alors de cachette dans la même pièce.

Une chasse, pour chaque fantôme :

- il traverse les écrans (il sort par un bord de l'un et entre par le bord opposé du suivant) puis se cache dans un des six meubles d'une pièce ;
- des signes le trahissent sur l'écran de cette pièce, de plus en plus nets : le meuble tremble, luit, deux yeux s'y ouvrent, et les bruits viennent de cet écran-là. D'autres meubles bougent pour tromper ;
- sur son téléphone, on choisit la pièce (un onglet par écran) et on touche le meuble. Fausse piste : quelques secondes de moins à l'horloge. S'il n'est pas trouvé à temps, il change de cachette ;
- débusqué, il faut l'aspirer ensemble : ceux qui regardent cette pièce tiennent le bouton ASPIRER (un aspirateur tenu trop longtemps surchauffe et se bloque 3 secondes) ;
- affaibli, il fuit vers une autre pièce. La rune qui lui barre la route s'affiche sur l'écran d'arrivée : ceux qui la voient la crient, les autres la touchent parmi trois ou quatre. Une mauvaise rune hante le téléphone (on le secoue pour s'en libérer). Passage barré : le fantôme est sonné et se vide plus vite. Sinon il s'échappe, reprend des forces et se recache.

Cinq fantômes de plus en plus coriaces (le dernier souffle les bougies et ne se montre qu'aux éclairs). À la fin : trois trophées (le flair, l'aspirateur, la clé des runes) et un gage pour le plus maladroit, ou pour tout le monde si minuit sonne avant le cinquième bocal.

**Plusieurs écrans.** Le premier écran ouvert mène la partie ; les téléphones ne parlent qu'à lui. Les autres le trouvent seuls quand ils sont dans la même soirée GeoBoum perso (même navigateur, ou écrans réunis par « Les écrans de la soirée ») : avec `ensemble/`, l'écran qui mène ouvre lui-même le jeu sur les autres écrans, et les rend à leurs applis à la fin. Sinon, bouton « Relier » : on tape le code de 4 lettres affiché sous le QR code de l'autre écran, ou on scanne son QR code avec un téléphone déjà entré (il propose de réunir les deux). `?seul` empêche un écran d'en suivre un autre, `#suit=CODE` l'y oblige. Si l'écran qui mène s'en va, un autre reprend la main.

Un écran qui suit ne calcule pas la partie : il reçoit l'état (trajet du fantôme en points de passage datés, signes, faisceaux, textes) avec l'heure de l'écran qui mène, et dessine la même chose au même instant. Sujets MQTT : `jeuxausol-fantome-v1/maison/<soirée>` (annonce de l'écran qui mène), `…/<code>/etat` (l'état, pour les écrans), `…/<code>/ecran/<id>` (présence des écrans), `…/<code>/j/<id>` (gestes des téléphones) et `…/<code>/r/<id>` (ce que chaque téléphone affiche).

Fichiers (`fantome/`) :

- `commun.js` : les pièces, les cinq fantômes (`SPECTRES` : vitesse, temps caché, vigueur, leurres), les runes, les gages, et le vol du fantôme (`FANTOME.vol`), commun aux écrans et aux téléphones.
- `ecran.js` : la partie (réglages en tête : `ATTENTE`, `DUREES` par niveau, `DRAIN`, `CHAUFFE`, `PEN`…), les téléphones, l'élection de l'écran qui mène, l'invitation des autres écrans. Bouton « Niveau » : facile, normal, difficile.
- `affiche.js` : ce que montre un écran à partir de l'état (textes en haut, rappel à l'envers en bas au sol seulement, horloge, bocaux, accueil, bilan) et les bruits de sa pièce.
- `scene.js` : le rendu WebGL. Chaque pièce est une image calculée avec Blender en cinq passes de lumière (lune, feu, trois faisceaux) que le jeu mélange en direct : bougies qui vacillent, noir complet, éclairs, lueur des aspirateurs à la couleur des joueurs. Le fantôme est un voile dessiné par le shader, les meubles hantés sont repérés par une carte d'identifiants.
- `sons.js` : tous les sons, fabriqués par le navigateur. `m.html` et `manette.js` : le téléphone.
- `img/` : les quatre pièces, leurs passes et les vignettes des meubles. `outils/` : les scripts Blender qui les calculent et les bancs d'essai, voir `outils/LISEZMOI.md`.
- Polices : `fantome/polices/LICENCES.txt`. Lampes de la maison : ambiance « manoir » et signes aux grands moments (`lib/lumieres.js`).

## La balle magique

L'objet qui traverse les écrans (`balle/`). Une balle se promène dans toute la maison : elle rebondit sur un écran, sort par un bord, arrive au même instant et à la même vitesse sur l'écran voisin, roule sur l'image au sol, puis saute dans le téléphone d'un invité. Dans le téléphone, elle roule pour de vrai quand on le penche, on peut l'attraper du doigt, et on la relance d'un coup de doigt vers le haut, par la porte de l'écran de son choix. De 1 à 5 écrans (télé, écran du salon, tablette, image au sol), de 0 à 12 téléphones, personne à l'ordinateur. Avec un seul écran, la balle va et vient entre cet écran et les téléphones.

- **La balade** (toute la soirée) : la balle vit sa vie. Au repos elle frémit, puis repart d'elle-même vers un écran voisin ou vers un téléphone. Un téléphone qui la garde plus de 26 secondes la voit s'échapper.
- **La patate chaude** (5 manches, environ 5 minutes) : touche →, bouton « Lancer une patate chaude » de l'écran, ou bouton du téléphone (à partir de 2 joueurs, départ après 10 secondes). La mèche ne brûle que dans les téléphones ; la balle rougit, et celui chez qui elle explose reçoit un gage, affiché en haut de l'écran. Bilan : « Sang-froid d'or » et « Mains brûlées ».
- **Quatre balles** (réglage « Balle ») : balle magique, bille de verre, balle de ping-pong, boule à facettes, chacune avec son poids, son rebond et son bruit. « Combien » : une à trois balles à la fois.

**Le plan des écrans.** Chaque écran dit sa taille (téléphone, tablette, écran, grand écran, télé, sol) : la balle garde ainsi à peu près la même taille réelle partout. Bouton « Placer les écrans » : on fait glisser chaque écran là où il est dans la pièce ; deux écrans côte à côte s'échangent la balle par le bord qui les sépare, un bord sans voisin fait rebondir. Chaque écran porte une couleur, reprise sur la lueur du bord par où la balle peut sortir et sur les portes des téléphones. Sans réglage, les écrans sont rangés côte à côte dans l'ordre où on les a ouverts.

**Plusieurs écrans.** Comme pour le fantôme de la maison : le premier écran ouvert mène, les autres le trouvent seuls dans la même soirée GeoBoum perso (avec `ensemble/`, il ouvre le jeu sur les autres écrans), sinon bouton « Relier à un autre écran » et code de 4 lettres. `?seul` empêche un écran de suivre.

**Comment la balle passe.** L'appareil qui tient la balle la calcule seul (rien ne voyage tant qu'elle reste chez lui). Quand elle sort, il le dit à l'écran qui mène, qui choisit l'arrivée et donne à l'appareil suivant le point, la vitesse et l'heure d'entrée. Le temps de vol (0,3 à 0,8 s) laisse au message le temps d'arriver ; chaque appareil règle son horloge sur celle de l'écran qui mène. Les messages sont numérotés et répétés jusqu'à l'accusé de réception ; une balle sans nouvelles reparaît sur l'écran qui mène. Sujets MQTT : `jeuxausol-balle-v1/maison/<soirée>`, `…/<code>/ecran/<id>` et `…/<code>/vers/<id>` (écrans), `…/<code>/j/<id>` et `…/<code>/r/<id>` (téléphones).

Fichiers (`balle/`) :

- `commun.js` : les balles (`OBJETS` : poids, rebond, frottement), les tailles d'écran (`TAILLES`), les gages de la patate chaude (`GAGES`), la physique (`Boite`) et le calcul des passages entre écrans (`voisins`, `trajet`).
- `poste.js` : ce que fait tout appareil qui tient une balle (capteurs du téléphone, doigt, vie de la balle au repos). `ecran.js` : l'écran qui mène (registre des balles, plan, téléphones, patate chaude ; réglages en tête : `ATTENTE`, `MANCHES`) et les écrans qui suivent. `m.html` et `manette.js` : le téléphone.
- `rendu.js` : le dessin WebGL (balles, ombres, reflets, lueurs des bords, chaleur). `sons.js` : tous les sons, fabriqués par le navigateur.
- `outils/banc.mjs` : banc d'essai (écrans et téléphones joués par des robots, mode d'emploi en tête). `outils/essai-rendu.html` : les quatre balles seules.
- Polices : `balle/polices/LICENCES.txt`. Lampes de la maison : ambiance « fête », signes à l'explosion et au bilan.
