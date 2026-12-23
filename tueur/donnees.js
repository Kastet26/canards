/* Le tueur de la ville : tout ce que l'écran et les téléphones ont en commun (noms de la ville, pistes, textes).
   La ville s'appelle Brumont. Le tueur, que les journaux appellent « le Corbeau », téléphone au commissariat :
   il frappera à minuit. Quatre pistes mènent à sa cachette, un des seize bâtiments abandonnés de la carte :
   E l'écoute (antennes et bruits de fond des appels), C les caméras (le trajet de sa camionnette),
   T les témoins (la camionnette, la façade), A les archives (fiches du cadastre, vol, factures d'eau). */
const PISTES={T:{n:'Témoins',c:'#ffb252',m:'Interroge les témoins. Ils décrivent la camionnette du Corbeau et la façade de sa cachette.'},
  C:{n:'Caméras',c:'#74e39a',m:'Retrouve la camionnette du Corbeau sur les vidéos de 20 h à 21 h. Le dernier passage te dit dans quel quartier elle est entrée… et restée.'},
  A:{n:'Archives',c:'#c79bff',m:'Tu as les fiches des seize bâtiments abandonnés. Quand quelqu’un décrit une façade ou un ancien métier, c’est toi qui sais lesquels collent.'},
  E:{n:'Écoute',c:'#55c8ff',m:'À chaque appel du Corbeau, garde le doigt appuyé pour le localiser. Ensuite, isole le bruit de fond.'}};
const ORDRE_PISTES='TCAE';
const QUARTIERS={G:{n:'la Gare',de:'de la Gare',a:'à la Gare'},C:{n:'la Cathédrale',de:'de la Cathédrale',a:'à la Cathédrale'},P:{n:'le Vieux-Port',de:'du Vieux-Port',a:'au Vieux-Port'},
  U:{n:'les Usines',de:'des Usines',a:'aux Usines'},S:{n:'le Stade',de:'du Stade',a:'au Stade'},H:{n:'les Hauts',de:'des Hauts',a:'aux Hauts'}};
/* sept caméras, une à chaque passage entre deux quartiers (q) */
const CAMERAS=[{n:'Boulevard de la Gare',q:'GC'},{n:'Rue du Port',q:'CP'},{n:'Avenue des Usines',q:'US'},{n:'Avenue du Parc',q:'SH'},{n:'Pont de Fer',q:'GU'},{n:'Pont Vieux',q:'CS'},{n:'Pont des Docks',q:'PH'}];
const ANTENNES=[{n:'Nord',c:'#55c8ff',k:'bleu'},{n:'Est',c:'#c79bff',k:'violet'},{n:'Sud',c:'#74e39a',k:'vert'},{n:'Ouest',c:'#ffb252',k:'orange'}];
const BRUITS={cloches:{n:'des cloches',p:'d’un clocher'},train:{n:'un train',p:'de la voie ferrée'},corne:{n:'une corne de brume',p:'du port'},
  manege:{n:'la musique d’un manège',p:'de la fête foraine'},sirene:{n:'une sirène d’ambulance',p:'de l’hôpital'},usine:{n:'un marteau d’usine',p:'des usines'}};
const NB=16,PAS_M=20,RAIDS=3,PENALITE=25;
/* anciens usages : 4 familles de 4, l'énigme du Corbeau désigne la famille */
const FAMILLES=['le spectacle','le sucre','l’eau','les machines'];
const USAGES=[['Ancien cinéma Le Rex',0],['Ancien théâtre de marionnettes',0],['Ancien dancing Le Tango Bleu',0],['Ancien cirque d’hiver',0],
  ['Ancienne chocolaterie Cacaouette',1],['Ancienne biscuiterie Croque-Lune',1],['Ancienne confiserie Berlingot',1],['Ancienne fabrique de pain d’épices',1],
  ['Anciens bains-douches',2],['Ancienne piscine Neptune',2],['Ancienne blanchisserie La Bulle',2],['Ancien aquarium municipal',2],
  ['Ancienne imprimerie du journal',3],['Ancienne filature Bobinot',3],['Ancienne forge Marteau et Fils',3],['Ancienne scierie Copeau',3]];
const ENIGMES=[[['Là où je dors, autrefois, on applaudissait tous les soirs.','Aujourd’hui, il n’y a plus que moi dans la salle.'],['Chez moi, on faisait la queue pour entrer, et on ressortait en riant.','Le rideau est tombé. Pas moi.']],
  [['Ici, autrefois, ça sentait le sucre chaud. Les enfants en rêvaient.','Aujourd’hui, ça sent autre chose…'],['Dans mes murs, on fabriquait des caries par milliers.','Il reste une odeur de caramel. Et moi.']],
  [['Chez moi, autrefois, tout le monde finissait mouillé.','Aujourd’hui, tout est à sec. Sauf vos fronts, j’imagine.'],['Ici, l’eau coulait du matin au soir.','Elle ne coule plus que pour moi.']],
  [['Mes murs ont connu un vacarme d’enfer, des machines du matin au soir.','Écoutez ce silence… Il est à moi.'],['Ici, cent ouvriers criaient pour s’entendre.','Maintenant, je suis seul à faire du bruit.']]];
const VOLETS=['bleus','verts','rouges','gris'];
const PORTES=[['un rideau de fer','rideau de fer'],['une grande porte en bois','porte en bois'],['une grille rouillée','grille rouillée'],['une porte vitrée fêlée','porte vitrée fêlée']];
/* véhicules des vidéos : 0 à 3 = camionnettes (bit 1 : échelle sur le toit, bit 2 : un seul phare), puis le reste de la circulation */
const VEHICULES=['Camionnette','Camionnette','Camionnette','Camionnette','Taxi','Autobus','Scooter','Camion-benne'];
const ECHELLE=['sans rien sur le toit','avec une échelle sur le toit'],PHARE=['avec ses deux phares allumés','avec un seul phare allumé'];

const heure=m=>{m=Math.max(0,Math.round(m));const h=Math.floor(m/60)%24;return h+' h '+String(m%60).padStart(2,'0')};
const metres=u=>{const m=Math.round(u*PAS_M/50)*50;return m>=1000?(m/1000).toString().replace('.',',')+' km':m+' m'};
const maj=s=>s[0].toUpperCase()+s.slice(1);

/* ---------- les témoins ---------- */
const PERSONNAGES=[{n:'Mme Pichon',r:'concierge',b:'Et dites à la dame du troisième de baisser sa télé, tant que vous y êtes.'},
  {n:'Gaston',r:'pêcheur de nuit',b:'Sinon, ça ne mord pas ce soir. Trois heures pour une vieille godasse.'},
  {n:'Lola',r:'livreuse de pizzas',b:'Si vous l’attrapez, dites-lui qu’il me doit une quatre-fromages.'},
  {n:'Père Anselme',r:'sonneur de cloches',b:'Je sonne tous les quarts d’heure. Les voisins m’adorent.'},
  {n:'Mamie Suzette',r:'tricoteuse à sa fenêtre',b:'Restez cinq minutes, je vous tricote une écharpe.'},
  {n:'Bruno',r:'vigile de nuit',b:'Entre nous, je dormais un peu. Mais d’un seul œil.'},
  {n:'Kévin',r:'promeneur de chiens',b:'Mon chien a aboyé. Bon, il aboie aussi sur les poubelles.'},
  {n:'Mlle Rose',r:'fleuriste insomniaque',b:'Vous ne voulez pas un bouquet ? C’est moins triste qu’une enquête.'},
  {n:'Dédé',r:'chauffeur de taxi',b:'Je l’aurais bien suivi, mais le compteur ne tournait pas.'},
  {n:'Le petit Léo',r:'10 ans, pas couché',b:'Ne dites pas à maman que j’étais à la fenêtre.'}];
/* ce que dit un témoin : [sa déposition, ce qu'il répond à « Vous en êtes sûr ? »] selon le genre de renseignement (s) et sa valeur (x) */
function deposition(s,x){
  switch(s){
   case'ech':return x?['Une camionnette grise, avec une échelle attachée sur le toit. Elle a failli m’écraser le pied !','Sûr et certain : une échelle sur le toit. Elle dépassait à l’arrière.']
     :['Une camionnette grise toute bête. Rien sur le toit : pas d’échelle, pas de galerie.','Certain. Un toit tout lisse, j’ai l’œil.'];
   case'dep':return['Je l’ai vue démarrer vers 20 heures, du côté '+QUARTIERS[x].de+'. Elle est partie sur les chapeaux de roues.','Oui, oui, '+QUARTIERS[x].a+'. À 20 heures pile, mon feuilleton commençait.'];
   case'pas':return['En tout cas, il ne se cache pas '+QUARTIERS[x].a+'. J’y traîne toute la nuit : aucune camionnette ne s’y est arrêtée.','Rayez '+QUARTIERS[x].n+' de votre liste, parole d’honneur.'];
   case'vol':return['Je l’ai vu entrer dans un vieux bâtiment aux volets '+VOLETS[x]+'. Enfin, ce qu’il reste de la peinture.',maj(VOLETS[x])+', les volets. J’ai encore de bons yeux, quand même.'];
   case'por':return[['Il a baissé un rideau de fer derrière lui. Quel boucan !','Il a claqué une grande porte en bois, toute la rue a tremblé.','Il a refermé une grille rouillée. Elle grinçait à réveiller les morts.','Il est passé par une porte vitrée toute fêlée, en regardant derrière lui.'][x],'Je vous le répète : '+PORTES[x][0]+'. Notez-le bien.']}
  return['Je n’ai rien vu, moi.','Rien de rien.']}
const QUESTIONS=['Qu’avez-vous vu ?','Vous en êtes sûr ?','Autre chose ?'];
/* le résumé d'une déposition, pour le carnet */
function resume(s,x){return s==='ech'?'Camionnette grise '+ECHELLE[x]:s==='dep'?'Départ vers 20 h, du côté '+QUARTIERS[x].de:s==='pas'?'Pas '+QUARTIERS[x].a:s==='vol'?'Cachette : volets '+VOLETS[x]:'Cachette : '+PORTES[x][1]}

/* ---------- les appels du Corbeau ---------- (P = le prénom d'un joueur) */
const APPELS=[
  [['Bonsoir, commissaire. C’est encore moi.','Vos journaux m’appellent le Corbeau. J’aime bien.','À minuit, je frappe de nouveau. Trouvez-moi avant… si vous pouvez.'],
   ['Allô, la police ? Ici le Corbeau.','Vous avez jusqu’à minuit. Pas une minute de plus.','Je ne suis pas loin. Je ne suis jamais loin.']],
  null, /* le deuxième appel est l'énigme : voir ENIGMES */
  [['Tic, tac, commissaire.','Je vous vois, vous savez. P a l’air bien nerveux, ce soir.','Vos petites antennes me chatouillent.'],
   ['Encore moi. Vous tournez en rond, c’est touchant.','Dites à P de se calmer, je l’entends respirer d’ici.','L’heure tourne.']],
  [['Bientôt minuit.','C’est notre dernier appel, commissaire.','Après, il sera trop tard. Pour vous. Pour tout le monde.'],
   ['Vous êtes encore là ? Moi aussi.','Écoutez bien, je ne rappellerai plus.','À minuit, la ville est à moi.']]];
const DEBUT_ENIGME=['Toujours rien ? Je vous aide un peu.','Vous pataugez. Tenez, un cadeau.'];
const APPEL_RATE=[['Raté !','Il n’y avait personne, n’est-ce pas ?','Merci pour la visite, P. Et pour le temps perdu.'],['Mauvaise porte, commissaire.','J’ai adoré vous regarder courir.','P, la prochaine fois, réfléchissez avant d’enfoncer.']];
const APPEL_MINUIT=[['Minuit.','Trop tard, commissaire.','À la prochaine…']];
const HEURES_APPELS=[0,45,90,135]; /* minutes après 21 h */

/* ---------- la fin ---------- */
const RANGS=[[60,'Légendes de la police'],[105,'Fins limiers'],[150,'Bons flics'],[999,'Sauvés par le gong']];
const GAGES=['Le Corbeau exige une ronde : tout le monde tourne autour de la carte en croassant.',
  'Avis de recherche : chacun prend la pose de sa photo d’identité judiciaire. Face, profil, face.',
  'Tous au poste ! En file indienne, mains sur la tête, un tour complet de la pièce.',
  'Le plus bavard de l’équipe avoue un crime imaginaire, le plus ridicule possible.',
  'Interrogatoire : chacun dit où il était hier à 20 heures… en chantant.',
  'Une minute de silence pour votre carrière de détective. Le premier qui rit fait dix flexions.',
  'Le Corbeau veut une ovation : tout le monde l’applaudit debout en criant « Bravo le Corbeau ! ».',
  'Chacun imite une sonnerie de vieux téléphone, jusqu’à ce que quelqu’un décroche.',
  'Reconstitution : rejouez la poursuite au ralenti, policiers contre Corbeau, pendant vingt secondes.',
  'Le commissaire est furieux : chacun présente ses excuses à son voisin de gauche, à genoux.',
  'Portrait-robot : décrivez le Corbeau à voix haute, une phrase chacun, sans jamais rire.',
  'Fouille générale : tout le monde vide ses poches et présente l’objet le plus suspect.',
  'Filature ratée : chacun suit son voisin de droite en marchant exactement comme lui, un tour de pièce.',
  'Le Corbeau s’envole : battez des ailes tous ensemble jusqu’à la prochaine enquête.'];

/* ---------- qui tient quelle piste ---------- */
/* n joueurs, dans l'ordre d'arrivée : la liste des pistes de chacun. Les témoins ne sont jamais avec les caméras ni les archives quand on peut l'éviter : il faut se parler. */
function pistesDe(n){if(n<=0)return[];if(n===1)return['TCAE'];if(n===2)return['TE','CA'];if(n===3)return['T','C','AE'];return[...Array(n)].map((_,i)=>ORDRE_PISTES[i%4])}
/* la part d'un joueur dans une piste partagée : l'élément i va au porteur i modulo le nombre de porteurs */
const maPart=(i,rang,porteurs)=>porteurs<=1||i%porteurs===rang;
if(typeof module!=='undefined')module.exports={PISTES,QUARTIERS,CAMERAS,ANTENNES,BRUITS,NB,USAGES,ENIGMES,VOLETS,PORTES,PERSONNAGES,APPELS,pistesDe,maPart,deposition,resume,heure,metres,HEURES_APPELS,RAIDS,PENALITE,FAMILLES};
