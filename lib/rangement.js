/* Le rangement des jeux de Geogame, commun à l'accueil (menu.html) et à la télécommande (ensemble/m.html).
   Les cartes des jeux restent écrites dans menu.html : ce fichier dit seulement dans quelle FAMILLE chacune se range, onglet par onglet.

   POUR UN NOUVEAU JEU : écrire sa carte dans menu.html comme d'habitude, puis ajouter son adresse (le href de la carte) dans une famille de TELE
   et, ou, de SOL. Le lieu lui-même ne se décide pas ici : « sur la télé » = l'adresse est dans la liste AU_MUR de menu.html ; « au sol » = le jeu ne
   demande pas de téléphones, ou il est dans AU_SOL_AUSSI. Une carte qu'aucune famille ne cite n'est pas perdue : elle paraît dans une colonne
   « Nouveautés » de son onglet. On peut aussi écrire la famille sur la carte : <a class="jeu" data-famille="Rire" …>.

   TELE, SOL   [nom de la famille, sous-titre, [adresses dans l'ordre d'affichage]]
   AMB         l'onglet « L'ambiance de la fête » : [groupe, [[adresse, où ça s'affiche, titre, phrase, image]]]. Titre, phrase et image sont lus sur
               la carte de menu.html quand ils manquent ici. Une adresse qui commence par « telecommande: » n'a pas de page : la fiche explique que
               cela se lance depuis la télécommande.
   VERSIONS    un jeu qui existe en deux versions n'a qu'une ligne : {adresse affichée : [adresse de l'autre version, bouton de la première, bouton de l'autre]}
   TITRES      un titre plus court que celui de la carte, pour les colonnes
   CACHES      cartes gardées dans menu.html mais retirées de l'accueil
   MOTS        mots en plus pour la recherche (sans accents) */
(racine=>{
const R={
  TELE:[
    ["Rire","Bluff, impros et gages",["imposteur/","mensonge/","ouinon/","bruitages/","repondeur/","journal/","traducteur/","preferes/","soiree/?jeu=tableaux","soiree/?jeu=defile","soiree/?jeu=patate"]],
    ["Quiz","Questions et culture",["plateau/","sondage/","cachee/","bac/","bazar/","blindtest/"]],
    ["Chanter et danser","En musique",["karaoke/","dj/","rythmes/","soiree/?jeu=statues","soiree/?jeu=cercle","soiree/?jeu=fleches"]],
    ["Courses et duels","S'affronter, aller vite",["./","ballons/","dragon/","voitures/","serveur/","soleil/","chateaux/","soiree/?jeu=radeau"]],
    ["Faire équipe","Tous contre le chrono",["bombe/","vaisseau/","braquage/","urgences/","bille/"]],
    ["Enquêter","Indices et suspects",["manoir/","tueur/","lac/","crime/","tombeau/"]],
    ["Magie et frissons","Illusions et surprises",["hypno/","fantome/","balle/"]]],
  SOL:[
    ["Esquiver","Ça arrive sur toi",["musique/?jeu=rail","musique/?jeu=temple3d","musique/?jeu=haie3d","musique/?jeu=mur3d","musique/?jeu=vague3d","musique/?jeu=lasers","musique/?jeu=geant","flipper/","aventure/?jeu=tempete","soiree/?jeu=radeau","musique/?jeu=route","musique/?jeu=arcade","musique/?jeu=vertige"]],
    ["Sauter","À pieds joints, en rythme",["carres/","aventure/?jeu=flaques","aventure/?jeu=banquise","aventure/?jeu=fruits","aventure/?jeu=popcorn","aventure/?jeu=ninja","musique/?jeu=corde3d","musique/?jeu=marelle"]],
    ["Ne pas tomber","Le sol se dérobe",["musique/?jeu=lave3d","musique/?jeu=dalles","musique/?jeu=pont","musique/?jeu=nenuphar","aventure/?jeu=fragile"]],
    ["Danser","En musique",["chaises/","statues/","soiree/?jeu=statues","soiree/?jeu=cercle","soiree/?jeu=fleches","musique/?jeu=echo"]],
    ["Quiz et ballots","Répondre, viser",["blindtest/","musique/?jeu=vraifaux","france/","europe/","musique/?jeu=monde","soiree/?jeu=chiffre","musique/?jeu=cible","musique/?jeu=peche","musique/?jeu=cherche"]],
    ["Rire","Gages et poses",["preferes/","soiree/?jeu=tableaux","soiree/?jeu=defile","soiree/?jeu=patate","musique/?jeu=noeuds","chifoumi/","musique/?jeu=canards","musique/?jeu=studio"]],
    ["Magie et frissons","Illusions et suspense",["voyante/","pensees/","hypno/","casse/","monstre/","ombres/","musique/?jeu=enquete","fantome/","balle/"]]],
  AMB:[
    ['Musique et lumières',[['jukebox/','Écran du salon'],['soiree/?jeu=piste','Télé ou sol'],['lumieres/','Toute la maison','Les lumières','Tes lampes Hue et Tuya suivent la musique et les jeux : réglage des lampes et du programme du PC.','apercus/accueil-lumieres.jpg']]],
    ['Fils rouges',[['missions/','Écran du salon'],['oscars/','Télé'],['baguette/','Tous les écrans']]],
    ['Sur la table du repas',[['nappe/','Projecteur'],['nappe/?ambiance=train','Projecteur'],['nappe/?ambiance=craque','Projecteur']]],
    ['Grands moments',[['soiree/?jeu=minuit','Cet écran'],['telecommande:alertes','Tous les écrans','Alertes surprises et minuit partout','Sol en lave, danse, chuchotement, et le compte à rebours de minuit sur tous les écrans à la fois : ces surprises se déclenchent depuis ta télécommande, une fois « Mes écrans » ouvert.','apercus/accueil-alertes.jpg']]],
    ['Sur les écrans et dans la cuisine',[['hotte/','Projecteur de la cuisine'],['espace/','Projecteur de la cuisine'],['photos/','Écran du salon'],['bestiole/','Télé, entre deux jeux']]],
    ['Sur la tablette du mur',[['ensemble/?r=mur','Toute la soirée','Toutes les surprises','Le scanner, la bestiole, le distributeur, le bouton interdit : un rideau se ferme, la surprise suivante arrive. Elles se relaient au fil de la soirée, jamais sous les doigts de quelqu’un, et ton téléphone les commande. À ouvrir sur la tablette du mur.','apercus/surprises.jpg'],['scanner/','Tablette, à l’arrivée'],['distributeur/','Tablette, pendant la fête'],['bouton/','Tablette, pendant la fête'],['magicien/','Tablette'],['tableau/','Tablette']]]],
  DEPART:'ensemble/',
  VERSIONS:{'musique/?jeu=rail':['musique/?jeu=saute','Lancer en 3D','Version 2D'],'musique/?jeu=temple3d':['musique/?jeu=temple','Lancer en 3D','Version 2D'],'musique/?jeu=lasers':['musique/?jeu=laser','Lancer en 3D','Version 2D'],'musique/?jeu=lave3d':['musique/?jeu=lave','Lancer le volcan','Avec ta musique Spotify']},
  TITRES:{'karaoke/':'Karaoké','musique/?jeu=lave3d':'Sol en lave','statues/':'Statues néon','blindtest/':'Blind test'},
  CACHES:['bar/'],
  BALLOTS:["europe/","france/","musique/?jeu=cible","musique/?jeu=monde","musique/?jeu=peche","soiree/?jeu=chiffre","soiree/?jeu=patate"],
  MOTS:{"ensemble/?r=mur":"tablette mur surprises rideau rotation relais scanner bestiole distributeur bouton ascenseur defiler","scanner/":"scanner corporel corps main rayon laser radio hopital medecin docteur diagnostic ordonnance rapport fromage compatibilite couple veritometre tablette arrivee","distributeur/":"distributeur automatique machine a sous ticket gage pouvoir cafe canette caillou canard clavier numero coince vitre tablette","bouton/":"bouton rouge interdit danger bougie souffler noir lampes eteindre alarme gage tablette","hotte/":"cuisine hotte creature monstre yeux bouche dragon projecteur fire stick nourrir minuit","espace/":"cuisine hotte espace planete etoiles galaxie carrelage ocean lave foret horloge meduse serpent papillon voeu etoile filante illusion trou projecteur minuit","jukebox/":"jukebox juke box musique playlist spotify chanson","photos/":"photo selfie album","soiree/?jeu=piste":"boite de nuit disco lumieres","oscars/":"vote ceremonie trophee","baguette/":"magie magicien sorcier sort formule telephone lampes casser eteindre vert geste","bestiole/":"tamagotchi animal","nappe/":"table repas diner riviere poissons carpes eau projecteur","nappe/?ambiance=train":"table repas diner train miniature village neige noel hiver projecteur","nappe/?ambiance=craque":"table repas diner bois fissure gouffre lave oeil monstre etoiles baleine tentacules illusion projecteur","lumieres/":"hue tuya lampes ampoules","telecommande:alertes":"alerte lave nouvel an","imposteur/":"bluff masque","mensonge/":"bluff","ouinon/":"micro","bruitages/":"micro doublage film","repondeur/":"micro","journal/":"tele prompteur","traducteur/":"micro","preferes/":"dilemme debat","soiree/?jeu=tableaux":"pose photo","soiree/?jeu=defile":"pose","soiree/?jeu=patate":"gage musique","plateau/":"quiz questions culture","sondage/":"quiz famille en or","cachee/":"quiz buzzer","bac/":"quiz mots","bazar/":"quiz juste prix","blindtest/":"quiz musique chanson","karaoke/":"chanter chanson youtube musique","dj/":"danse rythme musique","rythmes/":"micro musique","soiree/?jeu=statues":"danse musique 1 2 3 soleil","soiree/?jeu=cercle":"danse musique","soiree/?jeu=fleches":"danse rythme","./":"course","ballons/":"secouer","dragon/":"adresse","voitures/":"course","serveur/":"adresse verres","soleil/":"course statue","chateaux/":"duel equipes","soiree/?jeu=radeau":"esquiver riviere","bombe/":"cooperatif enigmes","vaisseau/":"cooperatif espace","braquage/":"cooperatif coffre","urgences/":"cooperatif hopital","bille/":"cooperatif labyrinthe","manoir/":"enquete cluedo roles","tueur/":"enquete police","lac/":"enquete","crime/":"enquete","tombeau/":"escape game enigmes egypte","hypno/":"magie illusion","fantome/":"frisson manoir ecrans","balle/":"magie ecrans patate","musique/?jeu=vague3d":"mer","aventure/?jeu=tempete":"bateau","aventure/?jeu=banquise":"glace","aventure/?jeu=fruits":"casser","aventure/?jeu=ninja":"casser","musique/?jeu=corde3d":"rythme","musique/?jeu=marelle":"rythme","carres/":"square jump rythme","musique/?jeu=lave3d":"volcan spotify musique","statues/":"danse musique 1 2 3 soleil","chaises/":"danse musique","musique/?jeu=echo":"memoire rythme","musique/?jeu=vraifaux":"quiz questions","musique/?jeu=monde":"quiz geographie carte","france/":"quiz geographie carte","europe/":"quiz geographie carte","soiree/?jeu=chiffre":"quiz","musique/?jeu=cible":"viser","musique/?jeu=peche":"viser","musique/?jeu=cherche":"rapidite","musique/?jeu=noeuds":"twister","musique/?jeu=studio":"photo souvenir","chifoumi/":"bluff duel","voyante/":"magie tarot","pensees/":"magie","monstre/":"frisson silence","casse/":"frisson cambriolage suspense","ombres/":"theatre","musique/?jeu=enquete":"logique"}};
/* la famille d'une adresse dans un onglet ('tele' ou 'sol') : son nom, ou '' */
R.famille=(h,lieu)=>{for(const f of lieu==='sol'?R.SOL:R.TELE)if(f[2].includes(h))return f[0];return''};
if(typeof module!=='undefined'&&module.exports)module.exports=R;else racine.RANGEMENT=R;
})(typeof window!=='undefined'?window:globalThis);
