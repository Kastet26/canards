/* L'Europe géante : tout ce qui est propre à ce jeu. Le déroulé est dans lib/carte-geante/ (commun avec La France géante).
   Les positions sont des x, y de 0 à 1 dans le carré de la carte (4 160 km de côté, projection européenne ETRS89-LAEA, EPSG:3035),
   depuis le coin en haut à gauche : de l'Islande à Chypre, du cap Nord à Malte. */
window.PAYS={
  cle:'europe',titre:'L’Europe géante',km:4160,
  /* tout le carré doit rester visible, avec un peu de marge : le cap Nord est tout en haut, Malte tout en bas, et leur rond d'or doit tenir dans l'image */
  cadre:[0,-.02,1,1.015],
  carte:{base:'carte/base.webp',masques:'carte/masques.png',pentes:'carte/pentes.webp',lumieres:'carte/lumieres.webp',
    /* les alentours, moins fins, pour remplir un écran large : du Groenland à la mer Caspienne */
    autour:{src:'carte/autour.webp',boite:[-.55769,-.21154,1.55769,1.21154]}},
  ico:'ico/',vues:'vues/',picto:'1f30d',
  /* [kilomètres, points] : ronds autour d'un lieu, bandes de part et d'autre d'un fleuve, bande autour d'un pays, d'une île, d'une mer ou d'un massif.
     Au sol, 150 km font à peu près la largeur d'un ballotin. */
  cercles:[[150,3],[350,2],[600,1]],bandes:[[60,3],[160,2],[320,1]],pres:[150,1],
  /* deux questions « pays » au plus par manche (drapeaux, spécialités), une seule pour les fleuves */
  parType:{zone:2},
  cats:[['capitales','Capitales'],['drapeaux','Drapeaux'],['monuments','Monuments'],['specialites','À table'],['nature','Fleuves, montagnes, mers et îles'],['histoires','Histoires étonnantes']],
  nuit:'capitales', /* le thème dont une question se joue de nuit, aux lumières des villes */
  manches:[{nom:'Le départ',mot:'Les grands classiques, pour se mettre en jambes.'},{nom:'Le grand voyage',mot:'On s’éloigne : il faut connaître ses voisins.'},{nom:'Les explorateurs',mot:'Pour les as de la carte. Bon courage !'}],
  rose:[.085,.615],
  /* villes nommées sur la carte quand la réponse s'affiche, et où le projecteur fait semblant de chercher */
  reperes:[["Paris",.3055,.6299],["Londres",.2717,.5544],["Madrid",.1609,.8366],["Rome",.4901,.8216],["Berlin",.4957,.5377],["Stockholm",.5505,.3506],["Moscou",.8453,.3731],["Kiev",.7853,.5455],["Athènes",.7304,.9003],["Bucarest",.7463,.722],["Vienne",.5539,.6493],["Dublin",.1824,.4877],["Reykjavik",.0797,.1438],["Istanbul",.8211,.798]],
  textes:{sous:'Le jeu des ballotins',intro:'Une question, et chacun pose son ballotin au bon endroit sur la carte. Plus on est près, plus on marque !',pose:'Posez votre ballotin sur la carte !',fin:'Bravo à tous !',
    /* [part du maximum, titre, pictogramme] */
    titres:[[.8,'Boussole vivante','1f9ed'],[.6,'Grand voyageur','1f9f3'],[.4,'Touriste éclairé','1f4f8'],[.2,'A raté sa correspondance','1f392'],[0,'A cherché Rome au pôle Nord','1f427']]}
};
