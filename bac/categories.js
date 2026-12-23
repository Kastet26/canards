/* Le petit bac : catégories et gages (le fichier des textes).
   d : rubriques du dictionnaire qui acceptent un mot d'office. Sans d, ce sont les joueurs qui jugent. */
const CATS={
classique:[
  {n:'Prénom',d:['prenom']},{n:'Ville',d:['ville']},{n:'Pays ou région',d:['pays','region']},{n:'Animal',d:['animal']},{n:'Fruit ou légume',d:['fruit']},{n:'Métier',d:['metier']},
  {n:'Sport',d:['sport']},{n:'Couleur',d:['couleur']},{n:'Fleur, arbre ou plante',d:['plante']},{n:'Instrument de musique',d:['instrument']},{n:'Vêtement',d:['vetement']},{n:'Partie du corps',d:['corps']},
  {n:'Moyen de transport',d:['transport']},{n:'Plat ou dessert',d:['aliment']},{n:'Boisson',d:['boisson']},{n:'Fromage',d:['fromage']},
  {n:'Objet de la maison'},{n:'Célébrité'},{n:'Film ou série'},{n:'Chanteur ou groupe'},{n:'Marque'},{n:'Personnage imaginaire'},{n:'Dans une trousse ou un bureau'},{n:'Verbe d’action'}],
soiree:['Une excuse pour arriver en retard','Un cadeau de Noël raté','Ce qu’on trouve sous le canapé','Un super-pouvoir inutile','Une insulte de pirate','Un surnom pour son amoureux','Un nom de groupe de rock',
  'Une raison de quitter la table','Ce que cache la belle-mère','Une phobie bizarre','Une très mauvaise idée','À ne jamais dire à un mariage','Un truc qui gratte','Un nom de chien ridicule','Ce que le Père Noël a dans la poche',
  'Un ingrédient de potion magique','Un truc qui pue','Un parfum de glace immonde','Ce qu’on fait en cachette','Une chose à ne pas mettre au micro-ondes','Un métier qui n’existe pas','Un objet à emporter sur une île déserte',
  'Un bruit gênant','Ce qu’on crie en tombant','Un nom de yaourt','Un truc qu’on rate toujours','Une raison d’appeler la police','Le pire déguisement','Ce que pense le chat','Une chose plus vieille que papi',
  'Un sport qui devrait exister','Un prénom de sorcière','Une chose interdite à la piscine','Le secret d’un voisin','Un titre de film nul','Ce qu’on trouve dans un sac à main','Une réponse à « Ça va ? »','Un truc qui fait peur la nuit',
  'Une maladie imaginaire','Un compliment bizarre','Ce qu’on regrette le lendemain','Une danse à inventer','Un mot qui sonne bien','À ne pas faire en réunion','Un truc collant'].map(n=>({n,rire:1}))};
const THEMES=[['Mélange',4,2],['Classique',6,0],['Soirée',1,5]];   // nom, catégories classiques, catégories pour rire
const TEMPS=[60,90,120],MANCHES=[3,5,8];
/* gages du dernier ; {n} : le prénom, {l} : une lettre de la partie */
const GAGES=[
  ['🤐','{n} ne doit plus prononcer un seul mot en {l} pendant cinq minutes.'],['🎤','{n} chante « Au clair de la lune » en remplaçant toutes les voyelles par des O.'],['🧑‍🏫','{n} récite la table de 7 avec la voix d’un maître très sévère.'],
  ['🐔','{n} mime trois animaux en {l}. Si personne ne trouve, on recommence.'],['🕺','{n} écrit son prénom dans l’air avec les hanches, lettre par lettre.'],['📣','{n} fait la météo de demain comme un commentateur de foot.'],
  ['💌','{n} fait un compliment à chacun, et chaque compliment commence par {l}.'],['🦩','{n} épelle son prénom à l’envers sur un pied.'],['🎬','{n} joue la scène d’adieu d’un film, avec une chaussure pour partenaire.'],
  ['🥖','{n} vend un objet de la pièce comme au marché, en criant.'],['🤖','{n} parle comme un robot jusqu’à la prochaine partie.'],['👑','{n} appelle tout le monde « Votre Majesté » pendant cinq minutes.'],
  ['🧊','{n} reste en statue pendant que chacun vient corriger sa pose.'],['🎺','{n} joue un solo de trompette, sans trompette.'],['🧦','{n} raconte sa journée du point de vue de ses chaussettes.'],['🐌','{n} traverse la pièce au ralenti, comme à l’arrivée d’un marathon.'],
  ['🍽️','{n} sert à boire à tout le monde avec l’accent d’un grand chef.'],['🔤','{n} dit une phrase de cinq mots qui commencent tous par {l}.']];
