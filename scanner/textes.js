/* Les textes du scanner corporel. Courts, lisibles de loin, sans accord qui désigne un homme ou une femme (« le sujet » sert à tout). */
'use strict';
/* un rapport prend un ingrédient dans chaque colonne, dans un ordre tiré au sort */
const INGREDIENTS=[
  ['fromage','raclette','chips','vin chaud','cornichon','crème brûlée','sauce blanche','pain perdu','chocolat caché','pâté en croûte','café froid','bûche de Noël','petits fours','clémentine','mayonnaise','tarte aux pommes','bonbons collés','foie gras','purée maison'],
  ['mauvaise foi','charme','curiosité','sarcasme','sommeil en retard','humour noir','tendresse','orgueil','flemme','panache','patience usée','talent caché','culot','nostalgie','gourmandise','bon goût','folie douce','jalousie légère','bonne volonté','esprit de contradiction'],
  ['rythme','paillettes','mystère','jazz','caféine','courants d’air','poussière d’étoiles','Wi-Fi','eau plate','karaoké','magie','élastique','années 80','brouillard','laine vierge','confettis','chewing-gum','musique d’ascenseur','sérieux','ressort']];
/* ce que le rayon trouve en chemin : l'endroit du corps, puis les constats */
const ORGANES={
  cerveau:['Cerveau',['en mode avion','47 onglets ouverts','mise à jour en cours','parti chercher des chips','plein à 98 %','en pause déjeuner']],
  oreilles:['Oreilles',['sélectives','pleines de refrains','n’entendent que « à table »','décoratives']],
  langue:['Langue',['bien pendue','prête à tout raconter','dépasse les limites','tournée sept fois, pour rien']],
  coeur:['Cœur',['format XXL','bat presque en rythme','à prendre','sous garantie','fait des bonds','double épaisseur']],
  foie:['Foie',['en réunion','demande un jour férié','fait ce qu’il peut','rédige sa démission','courageux']],
  estomac:['Estomac',['encore de la place','négocie un rab','compartiment dessert : vide','ne regrette rien','écho détecté']],
  hanches:['Hanches',['ne mentent pas','libres ce soir','verrouillées depuis 2009','prêtes à danser','sous tension']],
  mains:['Mains',['attirées par les chips','propres, pour l’instant','applaudissent trop tôt','ont touché le bouton']],
  genoux:['Genoux',['rayés','d’origine','craquent en si bémol','se souviennent de la Macarena','hors service']],
  pieds:['Pieds',['deux gauches','en avance sur la tête','veulent rentrer','refusent le slow','battent la mesure']]};
const DIAGNOSTICS=['Sujet stable, sauf au karaoké.','Rit de ses propres blagues. Avec raison.','Allergie aux gens pressés.','A déjà vidé le bol de chips. On le voit.','Danse mieux dans sa tête.','Dit « j’arrive » sans bouger.','Cache un talent. Très bien caché.','Résiste au froid, pas au fromage.',
  'Promet de partir tôt. Ment.','Taux de fête : supérieur à la normale.','Connaît les paroles à moitié.','Aucune trace de sérieux après 21 h.','A un avis sur la playlist.','Batterie faible, moral excellent.','Ne lit jamais les modes d’emploi.','Souffre d’une envie de dessert chronique.',
  'Regarde le plat de son voisin.','Dort en réunion, brille en soirée.','Perd ses clés, jamais son humour.','Gagne au loto. Un jour.','Dernière cuisine faite : des pâtes.','Parle aux plantes. Elles répondent.','Prétend avoir « juste goûté ».','Se resserre un verre d’eau. Bravo.',
  'Applaudit quand l’avion atterrit.','Garde les bons tickets de caisse.','A dit « plus jamais » trois fois.','Compatible avec tout le monde, ou presque.','Radiographie nette : que du bon.','Un petit vélo tourne dans la tête.','Présence de Père Noël : non confirmée.','Chante sous la douche, public debout.'];
/* ce que la machine prescrit : une petite chose à faire tout de suite */
const ORDONNANCES=['Trois câlins, à prendre tout de suite.','Vingt secondes de danse, sans musique.','Reprendre du fromage. C’est médical.','Un compliment à la personne à ta gauche.','Raconter la pire blague de ton répertoire.','Trinquer avec quelqu’un d’inattendu.','Un verre d’eau, cul sec. Très efficace.','Dire bonjour avec un accent, dix minutes.',
  'Une photo de groupe, au premier rang.','Marcher au ralenti jusqu’au buffet.','Choisir la prochaine chanson. Assumer.','Un duel de regards avec la personne suivante.','Faire rire quelqu’un en moins d’une minute.','Un pas de danse à chaque « santé ».','Servir à boire à deux personnes.','Imiter le cri d’un animal. Au choix du public.',
  'Avouer ton plat honteux préféré.','Apprendre un prénom que tu ignores.','Une ronde de deux tours, à trois.','Dire une vérité que personne ne croira.','Une révérence avant de quitter la machine.','Trouver ton sosie dans la pièce.','Parler comme à la radio pendant deux minutes.','Offrir la dernière bouchée à quelqu’un.',
  'Un selfie avec la première personne qui passe.','Défier quelqu’un à pierre, feuille, ciseaux.','Fermer les yeux et deviner qui te touche l’épaule.','Une ola. Il faut la lancer.'];
const TAMPONS=['Entrée autorisée','Entrée tolérée','Sous surveillance','Apte à la fête','Bon pour le service','À rescanner à minuit','Non conforme, mais sympa','Vu, et revu','Défaut d’origine','Classé sans suite'];
/* les rapports rares (un sur sept) : c'est écrit d'avance. c : la couleur */
const RARES=[
  {c:'#ffd23a',l:[[100,'fromage']],d:'Le sujet est un plateau de fromages.','o':'Tenir à température ambiante.',t:'À servir'},
  {c:'#7dff5a',l:[[70,'inconnu'],[29,'vert'],[1,'humain']],d:'Origine : pas d’ici.',o:'Dire « je viens en paix » à trois personnes.',t:'Bienvenue sur Terre'},
  {c:'#ffb020',l:[[60,'sang bleu'],[30,'couronne'],[10,'caprice']],d:'Sang royal détecté.',o:'Le premier qui passe te doit une révérence.',t:'Majesté'},
  {c:'#ff5a8a',l:[[50,'cœur'],[49,'encore du cœur'],[1,'le reste']],d:'Machine attendrie. Capteur embué.',o:'Un câlin collectif, tout de suite.',t:'Trop mignon'},
  {c:'#c89bff',l:[[99,'secret'],[1,'indice']],d:'Le sujet sait quelque chose.',o:'Chuchoter un secret à quelqu’un. N’importe lequel.',t:'Dossier classé'},
  {c:'#5ae0ff',l:[[55,'robot'],[40,'câbles'],[5,'mise à jour']],d:'Pas de pouls. Un ventilateur.',o:'Danser le robot, dix secondes.',t:'Redémarrage conseillé'},
  {c:'#ff7a3a',l:[[80,'piment'],[15,'fumée'],[5,'eau']],d:'Température : trop élevée pour la pièce.',o:'Tu mènes la prochaine danse.',t:'Attention, ça brûle'},
  {c:'#ffffff',l:[[33,'chat'],[33,'chat'],[34,'chat']],d:'Trois chats dans un manteau.',o:'Miauler pour demander à boire.',t:'Miaou'}];
/* la main s'est levée trop tôt */
const PRESSE={c:'#ffb020',l:[[85,'impatience'],[14,'courant d’air'],[1,'main']],d:['Main partie avant la fin.','Trop rapide pour la science.','Le sujet a mieux à faire, dit-il.'],o:['Patienter dix secondes sans parler.','Recommencer. En respirant.','Compter jusqu’à cinq, à voix haute.'],t:['À refaire','Brouillon','Parti trop tôt']};
/* beaucoup de doigts : plusieurs mains sur la vitre */
const FOULE={c:'#ff5ad0',l:[[45,'cohue'],[35,'fous rires'],[20,'doigts en trop']],d:['Plusieurs mains, un seul cerveau.','Sujet collectif. Très bruyant.','La machine a compté trop de doigts.'],o:['Photo de groupe obligatoire.','Tout le monde se lâche la main. Ou pas.','Une ola, maintenant.'],t:['Meute','Lot de plusieurs','Bande organisée']};
/* à deux : le pourcentage, puis le verdict et la suite */
const DUOS=[
  [25,['Même espèce, sans plus.','Accord trouvé sur le fromage.','La machine demande un médiateur.','Bon début pour une rivalité.'],['Un duel de pierre, feuille, ciseaux.','Se dire une chose gentille. Une seule.','Trinquer quand même.']],
  [55,['Bonne entente, à petite dose.','Compatibles jusqu’au dessert.','Équipe correcte au jeu de cartes.','Rien d’inquiétant.'],['Un selfie, chacun sa grimace.','Trouver un point commun en dix secondes.','Échanger vos places à table.']],
  [80,['Duo redoutable au karaoké.','Bêtises communes à prévoir.','La machine approuve.','Deux cerveaux, un bol de chips.'],['Chanter un refrain ensemble.','Inventer une poignée de main secrète.','Un pas de danse, synchronisé.']],
  [95,['Séparés à la naissance.','Fous rires garantis.','La machine rougit.','Ensemble, plus rien ne marche droit.'],['Une danse, là, tout de suite.','Raconter comment vous vous êtes connus.','Un câlin de dix secondes. On compte.']],
  [101,['Une seule et même personne.','Record de la soirée, ou presque.','La machine demande le mariage.'],['Parler à l’unisson pendant une minute.','Slow obligatoire, sans musique.']]];
const DIT={
  repos:[['POSE TA MAIN','et ne mens pas'],['LA VÉRITÉ','en cinq secondes'],['SANS DOULEUR','ou presque'],['QUI ES-TU ?','la machine le sait'],['À QUI LE TOUR ?','pose ta main']],
  court:['Reste !','Pas si vite','Garde la main posée'],reviens:'REPOSE TA MAIN',
  analyse:['Goûtage en cours…','Comptage des doigts…','Lecture des pensées…','Pesée de l’ego…','Recherche du rythme…','On vérifie deux fois…'],
  autre:['L’AUTRE MAIN','à la personne suivante'],ailleurs:['PAS ICI','la main va sur la plaque']};
