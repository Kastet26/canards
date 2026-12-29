/* Le train miniature : les mots des colis. Chacun s'adresse à la personne devant qui le train s'arrête (au plus 60 caractères environ). */
'use strict';
const TEXTES={
colis:[
'Livraison express : un compliment à votre voisin de droite',
'Contrôle des billets ! Racontez votre plus beau voyage',
'Prochain arrêt : le fromage. Préparez vos couteaux',
'Vous gagnez un aller simple pour la cuisine. Bon courage',
'Le chef de gare vous nomme maître du pain',
'Voiture 3, place 12 : changez de place avec quelqu’un',
'Portez un toast à la personne de votre choix',
'Un objet trouvé dans le train : votre sens du rythme. Prouvez-le',
'Quelle ville faut-il voir une fois dans sa vie ?',
'Votre correspondance est à gauche. Trinquez avec elle',
'Racontez votre pire trajet en trente secondes',
'Imitez l’annonce d’un quai de gare. Tout le monde écoute',
'Colis fragile : dites une chose gentille, très doucement',
'Vous avez droit à la dernière part. Défendez-la',
'Le train repart quand toute la table a levé son verre',
'Avec qui partiriez-vous demain, sans bagages ?',
'Billet gagnant : quelqu’un vous sert à boire',
'Un souvenir de vacances d’enfance, un vrai',
'Votre voisin de gauche a perdu son ticket. Pardonnez-lui',
'Lancez un sujet de conversation. Interdit : les retards de train',
'Le wagon-restaurant remercie la personne qui a cuisiné',
'Si vous étiez une gare, laquelle seriez-vous ?',
'Échangez votre serviette avec quelqu’un, sans un mot',
'Citez cinq villes en cinq secondes. Le train compte'],
nuit:['Faites un vœu avant que le train disparaisse','Quel est votre plus beau souvenir de l’année ?','Chut, le village dort. Parlez tout bas pendant une minute']};
if(typeof module!=='undefined')module.exports=TEXTES;
