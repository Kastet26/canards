/* Textes de fin de bataille : gages du camp battu et titres d'honneur. C'est le fichier à retoucher pour changer le ton. */
const GAGES=[
  ['🛡️','Haie d’honneur','Les battus forment une haie d’honneur, bras tendus : les vainqueurs passent dessous au pas royal.'],
  ['🐓','Le chevalier et son destrier','Chaque battu traverse la pièce au galop sur un cheval imaginaire, hennissement compris.'],
  ['📯','Les trompettes de la défaite','Les battus jouent la fanfare des vainqueurs à la bouche, pendant quinze secondes, le plus sérieusement possible.'],
  ['🧱','Reconstruisez le mur','Les battus se serrent en muraille, épaule contre épaule. Les vainqueurs ont dix secondes pour les faire rire.'],
  ['🍗','Le banquet','Les battus servent à boire aux vainqueurs, un torchon sur le bras, en les appelant « Votre Majesté ».'],
  ['🎭','La reddition','Un porte-parole des battus lit une lettre de capitulation, improvisée, larmes dans la voix.'],
  ['🗿','La statue du roi','Les battus fabriquent la statue équestre du vainqueur le plus adroit, avec leurs corps, et tiennent dix secondes.'],
  ['💃','Le bal des vaincus','Les battus dansent un menuet deux par deux, révérences comprises, pendant vingt secondes.'],
  ['📜','Le crieur public','Un battu annonce à la fenêtre, ou dans le couloir, la victoire du camp d’en face : « Oyez, oyez ! »'],
  ['🐸','Le fou du roi','Chaque battu doit faire rire un vainqueur en une seule grimace. Raté ? On recommence.'],
  ['🏋️','Les travaux du château','Les battus portent une pierre invisible de cent kilos d’un bout à l’autre de la pièce.'],
  ['👑','Le couronnement','Les battus couronnent les vainqueurs avec ce qu’ils trouvent : bonnet, torchon, saladier…'],
  ['🎶','La ballade du troubadour','Les battus chantent à tour de rôle un vers à la gloire des vainqueurs. Il faut que ça rime !'],
  ['🐢','La retraite au ralenti','Les battus fuient le champ de bataille au ralenti, comme au cinéma, jusqu’à la porte.'],
  ['🤝','Le traité de paix','Chaque battu fait un compliment sincère à un vainqueur, un genou à terre.'],
  ['🧙','La malédiction','Les battus lancent un sort ridicule aux vainqueurs, avec gestes et formule magique.'],
  ['🐑','Les moutons du seigneur','Les battus rejoignent leur place à quatre pattes, en bêlant.'],
  ['🎯','Catapulte humaine','Chaque battu imite une catapulte : on se charge, on se tend… et on lâche, bruitage obligatoire.'],
  ['🕯️','La veillée','Les battus racontent leur défaite à voix basse, comme une histoire qui fait peur, en vingt secondes.'],
  ['🧹','La corvée des douves','Les battus rangent les verres vides. Les vainqueurs montrent du doigt, sans se lever.'],
  ['🏰','Le garde royal','Un battu, choisi par les vainqueurs, monte la garde sans bouger ni sourire pendant trente secondes.'],
  ['🦢','La révérence','Chaque battu fait sa plus belle révérence à chaque vainqueur. Le jury note sur dix.']];
/* titres : mesure, seuil et façon de le dire */
const TITRES=[
  {k:'pierres',min:12,t:'Grand démolisseur',d:v=>v+' pierres descellées'},
  {k:'volee',min:8,t:'La plus belle volée',d:v=>v+' pierres d’un seul tir'},
  {k:'eau',min:2,t:'Arroseur des douves',d:v=>v+' tirs dans la rivière'},
  {k:'ding',min:1,t:'Sonneur de couronne',d:v=>v>1?v+' boulets sur la couronne':'Un boulet en pleine couronne'},
  {k:'fromage',min:6,t:'Maître fromager',d:v=>v+' pierres à la meule'},
  {k:'abeilles',min:2,t:'Dresseur d’abeilles',d:v=>v+' ruches envoyées'},
  {k:'casses',min:1,t:'Briseur de catapultes',d:v=>v>1?v+' catapultes touchées':'Une catapulte mise en pièces'}];
const VOLEES=['Belle volée !','Ça tremble !','Quel tir !','Le mur s’ouvre !','En plein dans le mille !','Bien visé !'];
