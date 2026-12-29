/* Les ambiances de la table. L'adresse choisit : nappe/ (la rivière) ou nappe/?ambiance=train. La table, le calage et les couverts sont communs à toutes.
   Une ambiance : ses mots (écran et téléphone), ses surprises (VIE.moment), ses lumières, et les fichiers à charger, qui donnent LUTINS, TEXTES, VIE, SONS et, sans eau, DECOR (voir le README). */
'use strict';
const AMBIANCES={
riviere:{titre:'La nappe vivante',chapo:'Une rivière coule entre les assiettes. Il faut un projecteur au-dessus de la table, une nappe blanche et une pièce sombre.',go:'Lancer la nappe',geste:'tu jettes du pain aux poissons',
  aide:'Touche l’eau pour jeter du pain aux poissons.',moments:[['saut','Poisson volant'],['bateau','Bateau en papier'],['averse','Averse'],['ronde','Ronde des carpes'],['floraison','Floraison'],['lanternes','Lanternes'],['papillons','Papillons']],
  heures:{defile:'La journée défile',jour:'Plein jour',soir:'Coucher de soleil',nuit:'Nuit des lanternes'},tapis:'La mousse',nombre:['Poissons','Aucun','Quelques-uns','Beaucoup'],messages:'Le bateau apporte des messages',son:'Bruit de l’eau',plan:['#1d8a8c','#1b7577','#3f8a3a'],
  scripts:['lutins.js','textes.js','rendu.js','vie.js','sons.js'],suite:n=>['saut','bateau','averse','ronde','floraison',n?'lanternes':'papillons']},
train:{titre:'Le train miniature',chapo:'Un train à vapeur traverse un village enneigé, entre les assiettes et les verres. Il faut un projecteur au-dessus de la table, une nappe blanche et une pièce sombre.',go:'Faire partir le train',geste:'tu siffles le train ou lances une boule de neige',
  aide:'Touche le train pour siffler, une maison pour ses lumières, la neige pour lancer une boule.',moments:[['colis','Livrer un colis'],['express','Train express'],['cerf','Un cerf sur la voie'],['montgolfiere','Montgolfière'],['neige','Tempête de neige'],['feu','Feu d’artifice'],['aurore','Aurore boréale']],
  heures:{defile:'La journée défile',jour:'Plein jour',soir:'Fin du jour',nuit:'Nuit au village'},tapis:'La neige',nombre:['Le train','Court','Moyen','Long'],nombreTel:1,messages:'Le train livre des colis avec un message',son:'Bruits du train',plan:['#8fb4d6','#a9c3df','#dfe9f4'],
  scripts:['train/lutins.js','train/textes.js','train/voie.js','train/sol.js','rendu.js','train/vie.js','train/sons.js'],suite:n=>['colis','cerf','express','montgolfiere','neige',n?'feu':'colis',n?'aurore':'express'],
  terrain:o=>VOIE.terrain(o),phases:[['soir',7],['nuit',16],['jour',9]],lumieres:{jour:{amb:[.93,.95,1],sol:1,nuit:0,f:.85},soir:{amb:[.90,.64,.72],sol:.5,nuit:.62,f:.6},nuit:{amb:[.24,.31,.50],sol:.15,nuit:1,f:.25}}}};
const AMB_ID=(()=>{const v=new URLSearchParams(location.search).get('ambiance');return Object.hasOwn(AMBIANCES,v||'')?v:'riviere'})(),AMB=AMBIANCES[AMB_ID];
