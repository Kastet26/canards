/* Le défi Geopix : tous les textes qu'on peut vouloir retoucher (annonces, commentaires, récompenses, gages).
   Les questions, elles, sont celles de france/questions.js et d'europe/questions.js. */
window.TEXTES={
  titre:'Le défi Geopix',
  intro:'Une question s’affiche : pose ta punaise sur la carte de ton téléphone, au plus près de la réponse. 100 points dans le mille, et un bonus pour le plus près !',
  /* les trois manches, selon les cartes choisies */
  manches:{
    deux:[{nom:'Le tour de France',mot:'Les grands classiques, pour se mettre en jambes.',cartes:['france']},
          {nom:'Cap sur l’Europe',mot:'On passe la frontière : il faut connaître ses voisins.',cartes:['europe']},
          {nom:'La grande finale',mot:'France puis Europe, pour les as de la carte. La dernière question compte double.',cartes:['france','europe']}],
    france:[{nom:'Tour de chauffe',mot:'Les grands classiques, pour se mettre en jambes.',cartes:['france']},
            {nom:'Les voyageurs',mot:'Ça se corse : il faut connaître son pays.',cartes:['france']},
            {nom:'La grande finale',mot:'Pour les as de la carte. La dernière question compte double.',cartes:['france']}],
    europe:[{nom:'Le départ',mot:'Les grands classiques, pour se mettre en jambes.',cartes:['europe']},
            {nom:'Le grand voyage',mot:'On s’éloigne : il faut connaître ses voisins.',cartes:['europe']},
            {nom:'La grande finale',mot:'Pour les explorateurs. La dernière question compte double.',cartes:['europe']}]},
  versCarte:{france:['Retour en France','On replie la carte de l’Europe : retour à la maison.'],europe:['Direction l’Europe','On change de carte : voici toute l’Europe, de l’Islande à Chypre.']},
  surprises:{
    envers:['La carte tourne !','Le nord passe en bas, sur l’écran comme sur ton téléphone.'],
    nuit:['La nuit tombe','Il ne reste que les lumières des villes…'],
    double:['Points doublés','La dernière question compte double pour tout le monde.']},
  /* ce que dit le téléphone selon les points de la punaise : [points au moins, phrases] */
  commentaires:[
    [100,['Dans le mille !','Pile dessus !','En plein dedans !','Un vrai GPS !']],
    [80,['Tout près !','Bien visé !','Presque parfait.']],
    [50,['Pas mal du tout.','Dans le bon coin.','Ça se tient.']],
    [20,['Ça chauffait…','Un peu loin.','Pas tout à fait.']],
    [1,['C’est loin, ça.','Il va falloir une boussole.','Aïe.']],
    [0,['Perdu dans la nature.','Complètement à l’ouest.','La carte était à l’endroit, pourtant.']]],
  notes:{mer:'Plouf ! Ta punaise est tombée à l’eau.',etr:'Ta punaise a passé la frontière.'},
  /* les récompenses de la fin : [clé, titre] ; la phrase est fabriquée par l'écran */
  prix:{mille:'Dans le mille',precis:'La punaise d’or',egare:'Le grand égaré',marin:'Le marin d’eau douce',pres:'Toujours le plus près'},
  /* le gage du dernier : [titre, consigne] */
  gages:[
    ['Le nord, les yeux fermés','Ferme les yeux, tourne trois fois sur toi-même, puis montre le nord. Les autres jugent.'],
    ['Le guide touristique','Fais visiter la pièce comme un monument historique, pendant trente secondes.'],
    ['Météo express','Présente la météo de demain devant l’écran, avec les gestes.'],
    ['Carte postale','Dis à voix haute la carte postale que tu enverrais de l’endroit où est tombée ta pire punaise.'],
    ['Le GPS humain','Guide quelqu’un jusqu’à la cuisine avec une voix de GPS : « dans deux mètres, tournez à gauche ».'],
    ['Cinq capitales','Cite cinq capitales d’Europe en dix secondes. Tout le monde compte à voix haute.'],
    ['Consignes de sécurité','Mime les consignes de sécurité d’un avion, sans dire un mot.'],
    ['Spécialité locale','Vante le plat de ta région comme dans une publicité à la télé.'],
    ['Tour du monde','Dis bonjour dans quatre langues différentes.'],
    ['Le douanier','Contrôle le passeport imaginaire de chaque joueur, très sérieusement.'],
    ['Office de tourisme','Explique en vingt secondes pourquoi ta ville est la plus belle du monde.'],
    ['Le commandant de bord','Annonce l’atterrissage à tes passagers : météo, heure locale et remerciements.'],
    ['Accent du voyage','Jusqu’à la prochaine partie, parle avec l’accent d’une région choisie par ton voisin de gauche.'],
    ['La rose des vents','Debout ! Le groupe crie nord, sud, est ou ouest, et tu sautes du bon côté. Dix fois de suite.']]
};
