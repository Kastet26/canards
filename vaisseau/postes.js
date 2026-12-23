/* Vaisseau en détresse : les douze postes de l'équipage, leurs commandes et les ordres à crier, les cinq secteurs, les gages.
   Une commande : [nom, genre, …]
     'b' bouton        [nom, 'b', mot sur le bouton, ordre]
     'i' interrupteur  [nom, 'i', ordre pour mettre en marche, ordre pour arrêter, [mot marche, mot arrêt]?]
     'n' niveau        [nom, 'n', mini, maxi, ordre avec {v}]
     's' sélecteur     [nom, 's', [positions], ordre avec {v} ou une phrase par position] */
const VAISSEAU=(()=>{
const POSTES=[
{cle:'machines',nom:'Salle des machines',court:'Machines',pic:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1l2.1-2.1M17 7l2.1-2.1',cmd:[
  ['Réacteur principal','n',0,3,'Réacteur principal sur {v} !'],
  ['Turbo','b','Enclencher','Enclenchez le turbo !'],
  ['Pompe à plasma','i','Démarrez la pompe à plasma !','Coupez la pompe à plasma !'],
  ['Hamster du générateur','b','Nourrir','Nourrissez le hamster du générateur !'],
  ['Boîte de vitesses','s',['Tortue','Lièvre','Fusée'],'Boîte de vitesses sur {v} !'],
  ['Soupape de secours','i','Ouvrez la soupape de secours !','Fermez la soupape de secours !',['Ouverte','Fermée']],
  ['Pot d’échappement','b','Ramoner','Ramonez le pot d’échappement !'],
  ['Refroidissement','n',1,4,'Refroidissement sur {v} !']]},
{cle:'boucliers',nom:'Boucliers',court:'Boucliers',pic:'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',cmd:[
  ['Bouclier avant','i','Levez le bouclier avant !','Baissez le bouclier avant !',['Levé','Baissé']],
  ['Bouclier arrière','i','Levez le bouclier arrière !','Baissez le bouclier arrière !',['Levé','Baissé']],
  ['Puissance des boucliers','n',1,4,'Puissance des boucliers sur {v} !'],
  ['Champ de force','s',['Mou','Ferme','Béton'],'Champ de force sur {v} !'],
  ['Pare-chocs','b','Gonfler','Gonflez les pare-chocs !'],
  ['Parapluie anti-météores','i','Ouvrez le parapluie anti-météores !','Fermez le parapluie anti-météores !',['Ouvert','Fermé']],
  ['Déflecteur','b','Polir','Polissez le déflecteur !'],
  ['Fréquence du bouclier','s',['Grave','Médium','Aiguë'],'Fréquence du bouclier sur {v} !']]},
{cle:'pilotage',nom:'Pilotage',court:'Pilotage',pic:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3.5 11H10M14 11h6.5M12 14v7',cmd:[
  ['Cap','s',['Bâbord','Tout droit','Tribord'],['Cap à bâbord !','Cap tout droit !','Cap à tribord !']],
  ['Frein à main','i','Serrez le frein à main !','Desserrez le frein à main !',['Serré','Desserré']],
  ['Clignotant','s',['Gauche','Éteint','Droite'],['Clignotant à gauche !','Coupez le clignotant !','Clignotant à droite !']],
  ['Klaxon','b','Klaxonner','Klaxonnez !'],
  ['Essuie-glaces','n',0,3,'Essuie-glaces sur {v} !'],
  ['Pilote automatique','i','Activez le pilote automatique !','Coupez le pilote automatique !'],
  ['Manche à balai','b','Tirer','Tirez sur le manche à balai !'],
  ['Rétroviseurs','b','Régler','Réglez les rétroviseurs !']]},
{cle:'radar',nom:'Radar',court:'Radar',pic:'M12 12l7-7M12 21a9 9 0 1 1 9-9M12 17a5 5 0 1 1 5-5M12 12h.01',cmd:[
  ['Portée du radar','n',1,4,'Portée du radar sur {v} !'],
  ['Antenne parabolique','i','Sortez l’antenne parabolique !','Rentrez l’antenne parabolique !',['Sortie','Rentrée']],
  ['Balayage','s',['Lent','Rapide','Panique'],'Balayage du radar sur {v} !'],
  ['Sonar','b','Ping','Envoyez un ping au sonar !'],
  ['Détecteur d’extraterrestres','i','Allumez le détecteur d’extraterrestres !','Éteignez le détecteur d’extraterrestres !'],
  ['Jumelles','b','Essuyer','Essuyez les jumelles !'],
  ['Écran radar','s',['Vert','Orange','Rouge'],'Écran radar en {v} !'],
  ['Alerte de proximité','n',0,3,'Alerte de proximité sur {v} !']]},
{cle:'armement',nom:'Armement',court:'Armement',pic:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 1v6M12 17v6M1 12h6M17 12h6',cmd:[
  ['Canon laser','b','Feu','Feu au canon laser !'],
  ['Torpilles','i','Armez les torpilles !','Désarmez les torpilles !',['Armées','Désarmées']],
  ['Tourelle','s',['Gauche','Centre','Droite'],['Tourelle à gauche !','Tourelle au centre !','Tourelle à droite !']],
  ['Puissance de feu','n',1,4,'Puissance de feu sur {v} !'],
  ['Lance-confettis','b','Tirer','Tirez au lance-confettis !'],
  ['Viseur','i','Allumez le viseur !','Éteignez le viseur !'],
  ['Pistolet à eau','b','Recharger','Rechargez le pistolet à eau !'],
  ['Munitions','s',['Laser','Plasma','Petits pois'],'Chargez les munitions {v} !']]},
{cle:'survie',nom:'Survie',court:'Survie',pic:'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',cmd:[
  ['Oxygène','n',1,4,'Oxygène sur {v} !'],
  ['Gravité artificielle','i','Activez la gravité !','Coupez la gravité !'],
  ['Chauffage','n',0,3,'Chauffage sur {v} !'],
  ['Éclairage','s',['Jour','Nuit','Disco'],'Éclairage en mode {v} !'],
  ['Désodorisant','b','Vaporiser','Vaporisez le désodorisant !'],
  ['Sas de secours','i','Ouvrez le sas de secours !','Fermez le sas de secours !',['Ouvert','Fermé']],
  ['Hublots','b','Aérer','Aérez le vaisseau !'],
  ['Signal des ceintures','i','Allumez le signal des ceintures !','Éteignez le signal des ceintures !']]},
{cle:'radio',nom:'Communications',court:'Radio',pic:'M12 13v9M12 13a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM7.5 16a6 6 0 0 1 0-9M16.5 16a6 6 0 0 0 0-9M4.5 19a10 10 0 0 1 0-15M19.5 19a10 10 0 0 0 0-15',cmd:[
  ['Radio','s',['La Terre','Mars','Maman'],['Appelez la Terre !','Appelez Mars !','Appelez maman !']],
  ['Volume de la radio','n',0,3,'Volume de la radio sur {v} !'],
  ['Signal de détresse','b','Envoyer','Envoyez le signal de détresse !'],
  ['Répondeur','i','Branchez le répondeur !','Débranchez le répondeur !',['Branché','Débranché']],
  ['Grande antenne','b','Orienter','Orientez la grande antenne !'],
  ['Traducteur','s',['Martien','Robot','Dauphin'],'Traducteur sur {v} !'],
  ['Haut-parleurs','i','Allumez les haut-parleurs !','Éteignez les haut-parleurs !'],
  ['Musique d’attente','b','Lancer','Lancez la musique d’attente !']]},
{cle:'cuisine',nom:'Cuisine',court:'Cuisine',pic:'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a2.5 2.5 0 0 1 0 5h-2M8 2v3M12 2v3',cmd:[
  ['Machine à café','b','Lancer','Lancez la machine à café !'],
  ['Grille-pain à plasma','n',1,4,'Grille-pain à plasma sur {v} !'],
  ['Frigo','i','Ouvrez le frigo !','Fermez le frigo !',['Ouvert','Fermé']],
  ['Four','s',['Tiède','Chaud','Volcan'],'Four sur {v} !'],
  ['Poubelles','b','Éjecter','Éjectez les poubelles !'],
  ['Hotte','i','Allumez la hotte !','Éteignez la hotte !'],
  ['Raclette','b','Faire fondre','Faites fondre la raclette !'],
  ['Mixeur','n',0,3,'Mixeur sur {v} !']]},
{cle:'infirmerie',nom:'Infirmerie',court:'Infirmerie',pic:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',cmd:[
  ['Défibrillateur','b','Charger','Chargez le défibrillateur !'],
  ['Pansements','b','Distribuer','Distribuez les pansements !'],
  ['Scanner','i','Allumez le scanner !','Éteignez le scanner !'],
  ['Dose de sirop','n',1,4,'Dose de sirop sur {v} !'],
  ['Lit médical','s',['Assis','Couché','Trampoline'],'Lit médical en position {v} !'],
  ['Quarantaine','i','Déclenchez la quarantaine !','Levez la quarantaine !',['Déclenchée','Levée']],
  ['Thermomètre','b','Secouer','Secouez le thermomètre !'],
  ['Robot infirmier','s',['Doux','Strict','Chatouilleur'],'Robot infirmier en mode {v} !']]},
{cle:'soute',nom:'Soute',court:'Soute',pic:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',cmd:[
  ['Porte de la soute','i','Ouvrez la porte de la soute !','Fermez la porte de la soute !',['Ouverte','Fermée']],
  ['Grue','s',['En haut','Au milieu','En bas'],['Grue en haut !','Grue au milieu !','Grue en bas !']],
  ['Tapis roulant','n',0,3,'Tapis roulant sur {v} !'],
  ['Cargaison','b','Larguer','Larguez la cargaison !'],
  ['Canot de sauvetage','b','Gonfler','Gonflez le canot de sauvetage !'],
  ['Filet à bagages','i','Tendez le filet à bagages !','Détendez le filet à bagages !',['Tendu','Détendu']],
  ['Caisse de bananes','b','Arrimer','Arrimez la caisse de bananes !'],
  ['Éclairage de la soute','n',1,4,'Éclairage de la soute sur {v} !']]},
{cle:'labo',nom:'Laboratoire',court:'Labo',pic:'M9 2h6M10 2v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 8V2M7 15h10',cmd:[
  ['Microscope','n',1,4,'Microscope sur {v} !'],
  ['Éprouvette','b','Agiter','Agitez l’éprouvette !'],
  ['Poulpe de l’aquarium','b','Nourrir','Nourrissez le poulpe !'],
  ['Centrifugeuse','i','Lancez la centrifugeuse !','Arrêtez la centrifugeuse !'],
  ['Expérience','s',['Prudente','Risquée','Interdite'],'Lancez l’expérience {v} !'],
  ['Cage de l’extraterrestre','i','Ouvrez la cage de l’extraterrestre !','Fermez la cage de l’extraterrestre !',['Ouverte','Fermée']],
  ['Bec Bunsen','n',0,3,'Bec Bunsen sur {v} !'],
  ['Échantillon','b','Étiqueter','Étiquetez l’échantillon !']]},
{cle:'buanderie',nom:'Buanderie',court:'Buanderie',pic:'M5 2h14a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM12 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM7 5.5h.01M10 5.5h.01',cmd:[
  ['Essorage','s',['400','800','1200'],'Essorage sur {v} !'],
  ['Lave-linge','i','Lancez le lave-linge !','Arrêtez le lave-linge !'],
  ['Chaussettes','b','Trier','Triez les chaussettes !'],
  ['Fer à repasser','n',1,4,'Fer à repasser sur {v} !'],
  ['Sèche-cheveux','i','Allumez le sèche-cheveux !','Éteignez le sèche-cheveux !'],
  ['Combinaisons','b','Plier','Pliez les combinaisons !'],
  ['Adoucissant','s',['Lavande','Océan','Fromage'],'Adoucissant parfum {v} !'],
  ['Aspirateur','n',0,3,'Aspirateur sur {v} !']]}];

/* Les cinq secteurs à traverser. temps = secondes pour exécuter un ordre (réglage « normal »). alertes = dangers pour tout l'équipage, à mi-chemin. */
const SECTEURS=[
 {nom:'Ceinture d’astéroïdes',menace:'roche',art:'un rocher',temps:14,alertes:[],c1:[.16,.30,.55],c2:[.50,.26,.14],txt:'Chaque ordre exécuté à temps pulvérise un rocher. Sinon, c’est la coque qui prend.'},
 {nom:'Nuage de comètes',menace:'glace',art:'une comète',temps:12.5,alertes:['meteores'],c1:[.10,.42,.60],c2:[.22,.20,.62],txt:'Les comètes filent plus vite. Et une pluie de météores approche.'},
 {nom:'Repaire des pirates',menace:'missile',art:'un missile',temps:11,alertes:['pirates'],c1:[.55,.12,.16],c2:[.42,.26,.08],txt:'Leurs missiles n’attendent pas. Si leur patrouille passe : plus un geste.'},
 {nom:'Champ de mines',menace:'mine',art:'une mine',temps:9.8,alertes:['hasard'],c1:[.14,.46,.30],c2:[.10,.22,.48],txt:'Les postes ont changé de commandes. On garde son calme. Ou pas.'},
 {nom:'Étoile en colère',menace:'feu',art:'une boule de feu',temps:8.8,alertes:['eruption','hasard'],c1:[.70,.28,.06],c2:[.60,.10,.10],txt:'Dernier secteur avant la maison. Protégez vos écrans des éruptions !'},
 {nom:'Retour à la maison',menace:'roche',art:'',temps:9,alertes:[],c1:[.10,.26,.55],c2:[.30,.18,.46],txt:'',arrivee:true}];
const NS=5;   /* nombre de secteurs à traverser ; le sixième décor est celui de l'arrivée */

/* [émoji, gage]. Avec {n} : pour la « tête en l'air » de l'équipage. Sans : pour tout le monde. */
const GAGES=[
 ['🐢','Évacuation en apesanteur : tout l’équipage fait le tour de l’image au ralenti, bras flottants.'],
 ['🪐','Système solaire : {n} fait le Soleil au milieu, les autres tournent autour pendant quinze secondes.'],
 ['📻','{n} lance le SOS, à genoux : « Mayday, mayday ! », avec la voix la plus dramatique possible.'],
 ['👽','{n} négocie avec les extraterrestres : dix secondes de discours en langue alien, gestes compris.'],
 ['🤖','Panne des traducteurs : tout l’équipage parle en robot jusqu’au prochain décollage.'],
 ['🚀','Décollage d’urgence : tout le monde accroupi, compte à rebours de 10 à 0 à voix haute, et on saute.'],
 ['❄','Cryogénie : l’équipage reste congelé quinze secondes. Le premier qui rit sert à boire.'],
 ['🕺','Danse de la gravité zéro : {n} improvise, tout l’équipage copie pendant vingt secondes.'],
 ['🎤','{n} chante l’hymne du vaisseau. Il n’existe pas : il faut l’inventer.'],
 ['🙏','{n} présente ses excuses au vaisseau, une main sur le cœur.'],
 ['🌙','Sortie en scaphandre : tout l’équipage fait le tour de l’image en marchant comme sur la Lune.'],
 ['🥤','{n} est de corvée de ravitaillement : à boire pour tout l’équipage.'],
 ['💫','Trou noir : chacun tourne trois fois sur lui-même, puis essaie de tenir sur un pied.'],
 ['📣','{n} fait l’annonce du commandant de bord : « Mesdames et messieurs, nous traversons une zone de… »'],
 ['🧟','L’équipage revient en zombies de l’espace pendant quinze secondes.'],
 ['🛸','{n} mime son enlèvement par une soucoupe volante. Bruitages obligatoires.'],
 ['🎖','Revue des troupes : l’équipage se met au garde-à-vous, {n} passe en commentant les tenues.'],
 ['🌍','Message à la Terre : chacun dit un mot, à tour de rôle, pour former la phrase d’adieu.']];

/* l'ordre à crier pour amener la commande d à la valeur v */
function ordre(d,v){const t=d[1];if(t==='b')return d[3];if(t==='i')return v?d[2]:d[3];if(t==='n')return d[4].replace('{v}',v);const o=d[3];return Array.isArray(o)?o[v]:o.replace('{v}',d[2][v])}
/* ce que le téléphone doit savoir d'une commande */
function fiche(id,d,v){const t=d[1],f={i:id,l:d[0],t,v};if(t==='b')f.b=d[2];else if(t==='i')f.m=d[4]||['Marche','Arrêt'];else if(t==='n'){f.a=d[2];f.z=d[3]}else f.p=d[2];return f}
return{POSTES,SECTEURS,NS,GAGES,ordre,fiche}})();
if(typeof module!=='undefined')module.exports=VAISSEAU;
