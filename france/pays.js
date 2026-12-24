/* La France géante : tout ce qui est propre à ce jeu. Le déroulé est dans lib/carte-geante/ (commun avec L'Europe géante).
   Les positions sont des x, y de 0 à 1 dans le carré de la carte (1 200 km de côté, projection Lambert 93), depuis le coin en haut à gauche. */
window.PAYS={
  cle:'france',titre:'La France géante',km:1200,
  /* la partie du carré qu'il faut toujours voir en entier : d'Ouessant à la Corse, de Dunkerque à Bonifacio (avec la place d'une épingle au nord) */
  cadre:[0,0,.985,.955],
  /* tout en bas, au milieu de l'image, il n'y a que l'Espagne et la mer : le rappel retourné peut se poser sur la carte, qui gagne en taille */
  rappelSurCarte:true,
  carte:{base:'carte/base.webp',masques:'carte/masques.png',pentes:'carte/pentes.webp',lumieres:'carte/lumieres.webp',
    /* les alentours, moins fins, pour remplir un écran large : image et sa place dans les mêmes unités */
    autour:{src:'carte/autour.webp',boite:[-.8925,-.26833,1.6075,1.19]}},
  ico:'ico/',vues:'vues/',picto:'1f5fa-fe0f',
  /* [kilomètres, points] : ronds autour d'un lieu, bandes de part et d'autre d'un fleuve, bande autour d'une région */
  cercles:[[50,3],[100,2],[200,1]],bandes:[[20,3],[50,2],[100,1]],pres:[50,1],
  cats:[['lieux','Lieux et monuments'],['villes','Villes'],['table','À table'],['nature','Fleuves, montagnes, îles'],['histoire','Histoire et célébrités'],['insolite','Insolite, fêtes et sport'],['carte','Régions et départements']],
  nuit:'villes', /* le thème dont une question se joue de nuit, aux lumières des villes */
  manches:[{nom:'Tour de chauffe',mot:'Les grands classiques, pour se mettre en jambes.'},{nom:'Les voyageurs',mot:'Ça se corse : il faut connaître son pays.'},{nom:'Les experts',mot:'Pour les as de la carte. Bonne chance !'}],
  rose:[.105,.70],
  /* villes nommées sur la carte quand la réponse s'affiche */
  reperes:[["Paris",.4846,.2633],["Lille",.5276,.0991],["Strasbourg",.8161,.2809],["Dijon",.6527,.4039],["Lyon",.6431,.5484],["Marseille",.6845,.7758],["Nice",.8103,.7322],["Ajaccio",.9213,.8914],["Toulouse",.4195,.7486],["Bordeaux",.2885,.6302],["Nantes",.2371,.4069],["Brest",.063,.2848],["Clermont-Ferrand",.5298,.5486]],
  textes:{sous:'Le jeu des ballotins',intro:'Une question, et chacun pose son ballotin au bon endroit sur la carte. Plus on est près, plus on marque !',pose:'Posez votre ballotin sur la carte !',fin:'Bravo à tous !',
    /* [part du maximum, titre, pictogramme] */
    titres:[[.8,'GPS vivant','1f9ed'],[.6,'Grand voyageur','1f9f3'],[.4,'Touriste éclairé','1f4f8'],[.2,'Perdu sans son téléphone','1f4f1'],[0,'A confondu la France avec l’Australie','1f998']]}
};
