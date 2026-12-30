/* Le distributeur : tout ce qu'il vend et tout ce qu'il dit. Des phrases courtes, lisibles de loin, sans accord au masculin ou au féminin : il ne sait pas qui achète.
   Pour en ajouter : une ligne de plus dans la bonne liste, [grand texte, petit texte]. */
'use strict';
const ARTICLES={
  11:{k:'calin',nom:'Câlin en conserve',prix:'2 bises',genre:'Bon pour',c:'#c81f3b',t:[
    ['Un câlin de huit secondes','Avec la première personne qui croise ton regard. Compte dans ta tête.'],['Un câlin collectif','Quatre personnes au moins. Personne ne lâche avant le « c’est bon » général.'],['Un câlin par surprise, de dos','La personne a trois essais pour deviner qui c’est.'],
    ['Une accolade de président','Petites tapes dans le dos, sourire figé, regard vers les caméras.'],['Un câlin au ralenti','Départ à quatre mètres l’un de l’autre. Musique de film recommandée.'],['Un câlin à quelqu’un que tu connais à peine','Dire bonsoir avant est un plus.'],
    ['Un câlin de retrouvailles','Comme à l’aéroport, après deux ans. Les larmes sont en option.'],['Un câlin à faire passer','Tu le donnes. La personne doit le donner à quelqu’un d’autre dans la minute.'],['Un câlin pour qui te reçoit ce soir','C’est son parquet, quand même.']]},
  12:{k:'courage',nom:'Courage liquide',prix:'1 grimace',genre:'Défi',c:'#a8741a',t:[
    ['Porte un toast','Debout, verre levé, et dix secondes de silence avant de parler.'],['Imite quelqu’un de la soirée','Les autres trouvent qui c’est. Sans vexer. Enfin, pas trop.'],['Raconte ton pire râteau','En moins d’une minute, avec les détails.'],
    ['Envoie « Je sais tout » à un de tes contacts','Et montre la réponse à tout le monde.'],['Chante le refrain de la chanson qui passe','Fort. La justesse est en option.'],['Laisse quelqu’un te recoiffer','Et garde le résultat une demi-heure.'],
    ['Demande un autographe à quelqu’un','Puis explique à tous pourquoi cette personne est célèbre.'],['Fais une demande en mariage','À un objet de la pièce. Genou à terre.'],['Appelle quelqu’un qui n’est pas là','Avec le haut-parleur, et une raison crédible.']]},
  13:{k:'mystere',nom:'Boîte mystère',prix:'? ? ?',genre:'Mystère',c:'#b8891c',t:[
    ['La boîte est vide.','Le mystère, c’est pourquoi tu l’as choisie.'],['Une boîte, dans la boîte.','Elle en contient une troisième. On va s’arrêter là.'],['Tout le monde change de place.','Tout le monde. Maintenant. Fais passer.'],
    ['Tu commandes la soirée pendant cinq minutes.','On te doit le respect, et des olives.'],['Un secret contre un secret.','Choisis quelqu’un. À l’oreille. Et on n’en reparle plus.'],['Des applaudissements.','Exige-les de toute la pièce, sans dire pourquoi.'],
    ['Offre groupée.','Commande deux autres articles, et fais les deux en même temps.'],['Ton animal de l’année : la moule.','Accroche-toi.'],['Quelqu’un ici te doit un service.','C’est toi qui choisis qui.']]},
  14:{k:'silence',nom:'Silence, 30 g',prix:'chut',genre:'Pouvoir',c:'#4a5566',t:[
    ['Tu peux faire taire quelqu’un','Un doigt sur ta bouche : cette personne se tait deux minutes. Valable une fois.'],['Droit de refus','Tu peux refuser un gage ce soir. Un seul. Choisis bien.'],['La prochaine chanson, c’est toi','Personne ne discute. Personne.'],
    ['Place réservée','Montre un siège : il est à toi pendant une heure.'],['Question obligatoire','Pose une question à qui tu veux. La vérité, ou un gage.'],['Immunité vaisselle','Valable jusqu’à demain midi. À faire confirmer par un témoin.'],
    ['Service à l’étage','Quelqu’un de ton choix t’apporte ton prochain verre, avec les manières.'],['Mot interdit','Choisis un mot. La prochaine personne qui le dit marche en canard.'],['Droit à l’image','Tu prends une photo de qui tu veux, dans la pose que tu veux.']]},
  21:{k:'danse',nom:'Talent de danse',prix:'1 pas',genre:'Danse',c:'#8a2bd0',t:[
    ['Danse comme si le sol brûlait','Quinze secondes. En chaussettes, c’est mieux.'],['Un slow avec un objet','Coussin, lampe, plante verte. Les yeux fermés.'],['Le miroir','Choisis quelqu’un : tu danses, l’autre copie tout.'],
    ['La danse du poulet, très digne','Comme à un mariage princier.'],['Danse sans bouger les pieds','Vingt secondes. Ils sont collés.'],['La danse de la victoire','Tu viens de gagner la Coupe du monde de fléchettes.'],
    ['Lance une chenille','Trois personnes au moins, et un tour complet de la pièce.'],['Un robot en fin de batterie','Commence à fond, finis au sol.'],['Fais danser quelqu’un qui ne danse jamais','On sait tous qui.']]},
  22:{k:'dignite',nom:'Dignité d’occasion',prix:'−50 %',genre:'Gage',c:'#1f3f86',t:[
    ['Parle comme une annonce de gare','Pendant cinq minutes. Attention à la fermeture des phrases.'],['Une serviette sur la tête','À garder jusqu’à ce que quelqu’un te demande pourquoi.'],['Défile comme sur un podium','D’un bout à l’autre de la pièce, avec demi-tour et regard.'],
    ['Vends cette chaise','Trente secondes pour convaincre toute la pièce. Elle est unique.'],['Finis tes phrases par « paraît-il »','Pendant dix minutes, paraît-il.'],['Fais la statue','À la prochaine chanson, tu te figes dix secondes.'],
    ['Présente quelqu’un comme un animal sauvage','Voix de documentaire. On chuchote.'],['Mange quelque chose sans les mains','Devant témoins.'],['Remercie ton verre','À voix haute. Il a toujours été là pour toi.']]},
  23:{k:'compliment',nom:'Compliments surgelés',prix:'3 sourires',genre:'À dire',c:'#1d7fc4',t:[
    ['« Tu rends les escaliers plus beaux. »','À la personne à ta gauche, les yeux dans les yeux.'],['« Tu as des coudes magnifiques ! »','À quelqu’un de l’autre côté de la pièce. Il faut donc crier.'],['« Quand tu manges des chips, on dirait du Mozart. »','À dire très lentement.'],
    ['« Quel temps fait-il, là-haut ? Ça a l’air beau. »','À la personne la plus grande.'],['« Merci d’avoir des dents. »','À genoux, main sur le cœur.'],['Trois compliments sincères','À trois personnes, en moins d’une minute.'],
    ['« Tu savais tout, et tu es là quand même. »','À la personne qui te connaît le mieux.'],['« J’ai failli pleurer dans la sauce. »','À la personne qui a cuisiné.'],['« Tu vieillis comme un bon fromage. »','C’est un compliment. Précise-le.']]},
  24:{k:'excuse',nom:'Excuse en spray',prix:'plus tard',genre:'Excuse',c:'#b08a00',t:[
    ['« J’ai un chat sur les genoux. »','Valable pour ne pas se lever. Même sans chat.'],['« Mon ostéo me l’interdit. »','Valable pour toute corvée, danse ou déménagement.'],['« J’allais justement le faire. »','Valable toute l’année. Air vexé obligatoire.'],
    ['« Allô ? Je ne capte plus. »','Valable aussi en face à face.'],['« C’est pas moi, c’est la tablette. »','Valable ce soir seulement.'],['« Je l’ai lu quelque part. »','Valable pour n’importe quelle bêtise.'],
    ['« Je goûtais, seulement. »','Valable devant le buffet, même la bouche pleine.'],['« Je dois arroser mes plantes. »','Valable pour partir tôt. Personne ne vérifie.'],['« C’était déjà cassé. »','Attention : une seule fois par maison.']]},
  31:{k:'chaussette',nom:'Chaussette célibataire',prix:'l’unité',genre:'Quête',c:'#1d6b57',t:[
    ['Trouve quelqu’un qui a presque tes chaussettes','Photo souvenir des quatre pieds.'],['Trouve quelqu’un de ton mois de naissance','Vous formez désormais une équipe.'],['Trouve trois points communs avec quelqu’un','« On respire tous les deux » ne compte pas.'],
    ['Trouve la personne qui a le plus mangé','Et remets-lui une médaille imaginaire.'],['Trouve quelqu’un qui sait siffler','Et fais-lui siffler la Marseillaise.'],['Trouve quelqu’un de ta taille','Échangez un vêtement, le temps d’une chanson.'],
    ['Trouve la pire photo d’identité de la soirée','Concours immédiat. Le public vote.'],['Trouve la deuxième chaussette','Quelqu’un ici sait où elle est.'],['Trouve la personne qui a le plus peur du ridicule','Et fais équipe avec elle.']]},
  32:{k:'caillou',nom:'Caillou',prix:'gratuit',genre:'Caillou',c:'#55585c',t:[
    ['C’est un caillou.','Il ne fait rien. Toi non plus, remarque.'],['C’est encore un caillou.','À quoi t’attendais-tu ?'],['Il a trois cents millions d’années.','Il attendait quelqu’un d’autre.'],
    ['Félicitations, il est à toi.','Donne-lui un prénom, et présente-le à trois personnes.'],['Le caillou trouve que tu bouges trop.','Reste immobile dix secondes avec lui.'],['Ce n’est pas un caillou.','C’est une montagne très timide.'],
    ['Rien.','Mais du solide.'],['Le caillou a une question.','Il la posera dans deux mille ans.'],['Le caillou t’a à l’œil.','Il n’a pas d’œil. C’est ça qui est inquiétant.']]},
  33:{k:'sansgene',nom:'Sans gêne, entier',prix:'1 secret',genre:'Question',c:'#1f8a4a',t:[
    ['Quel est ton dernier mensonge ?','Ceux de ce soir comptent double.'],['Qui, ici, tiendrait le moins longtemps en prison ?','Et pourquoi. Avec des preuves.'],['Ta recherche internet la plus honteuse du mois ?','On peut vérifier.'],
    ['Qu’envies-tu à la personne la plus proche ?','Réponds en la regardant.'],['Quel cadeau as-tu déjà revendu ?','Ou vas-tu revendre. On écoute.'],['Quelle chanson écoutes-tu en cachette ?','Très bien. Maintenant, mets-la.'],
    ['Quel est ton pire défaut ?','Ce sont les autres qui répondent.'],['Qui, ici, a déjà parlé de toi dans ton dos ?','Montre du doigt.'],['À qui confierais-tu ton téléphone déverrouillé ?','Vas-y. Dix secondes.']]},
  34:{k:'canard',nom:'Canard de conseil',prix:'1 coin',genre:'Le canard dit',c:'#d08a00',t:[
    ['Coin.','Traduction : rappelle ta mère.'],['Coin coin.','Traduction : tu as raison, mais personne ne t’écoute.'],['…','Le canard a eu une longue journée.'],['Coin, coin, coin.','Traduction : investis dans le pain.'],
    ['COIN.','Traduction : arrête de tout remettre à demain. On en reparle demain.'],['Coin ?','Traduction : et toi, où en es-tu dans la vie ?'],['Coin coin coin coin.','Traduction : l’amour est tout près. Les toilettes aussi.'],
    ['Coin… coin.','Traduction : bois un grand verre d’eau.'],['Coin !','Traduction : quelqu’un derrière toi ment.']]}};
const DIT={
  /* l'afficheur, au repos : deux lignes de neuf signes au plus, ou une phrase qui défile */
  invite:['COMPOSE','UN NUMÉRO'],
  repos:['ICI, ON NE REND PAS LA MONNAIE','NOUVEAU : LE CAILLOU','DIGNITÉ : STOCK LIMITÉ','LE 13 ? MYSTÈRE.','PROMO : 2 CÂLINS POUR LE PRIX DE 2','APPROCHE, JE NE MORDS PAS','LE CANARD A UN CONSEIL POUR TOI','QUELQU’UN A FAIM DE SILENCE ?','JE SUIS OUVERTE. TOUJOURS. SANS PAUSE. À L’AIDE.','COURAGE LIQUIDE : À CONSOMMER SANS MODÉRATION DU RIDICULE'],
  an:['BONNE ANNÉE ! RIEN N’A CHANGÉ.','DÉJÀ PÉRIMÉ : L’ANNÉE DERNIÈRE'],
  /* le prix à payer : [grand, petit, accepté, chicané] */
  payer:[['Une grimace','La plus laide que tu aies.','Grimace acceptée.','Tu appelles ça une grimace ? Bon.'],['Un clin d’œil','À quelqu’un dans la pièce.','Clin d’œil encaissé.','C’était les deux yeux. Passons.'],['Un cri d’animal','Au choix. Fort.','Magnifique. C’était quoi ?','Même le canard a honte.'],
    ['Un compliment','À moi. À voix haute.','Oh. Personne ne me parle jamais.','On sent que tu te forces.'],['Un pas de danse','Devant la vitre.','Vu. On oublie vite.','La monnaie, c’était trop demander ?'],['Un genou à terre','Comme pour une demande.','C’est oui.','Laisse-moi y réfléchir. Bon, oui.'],
    ['Un baiser soufflé','Vers quelqu’un. Vise bien.','En plein cœur.','Raté, mais on a compris l’idée.'],['Ton meilleur profil','Et on ne bouge plus.','L’autre était mieux.','Il n’y a pas de meilleur profil. Tant pis.'],['Un « s’il te plaît »','À voix haute.','Tu vois, quand tu veux.','Et le sourire ? Bon.'],
    ['Un secret','Chuchote-le à la vitre.','Je ne dirai rien. Promis.','C’est tout ? Je m’attendais à pire.'],['Un air intelligent','Trois secondes suffiront.','Bien imité.','On va dire que ça passe.']],
  offert:[['Offert par la maison.','Ça n’arrive jamais. Profites-en.'],['Paiement oublié.','Je fais semblant de n’avoir rien vu.']],
  coince:[['Coincé !','Tape vite sur la vitre.'],['Aïe. Coincé.','Tapote la vitre, plein de fois.'],['Presque…','Il est coincé. Tape sur la vitre.']],
  coups:['Encore !','Plus vite !','Il a bougé !','Des deux mains !','Tout le monde s’y met !','Presque !','Il hésite…','Continue !'],
  tombe:['Enfin.','Voilà.','Pas trop tôt.','Tu vois, quand tu insistes.'],
  seul:'Bon. Je m’en occupe.',deux:['Deux pour le prix d’un.','N’en parle à personne.'],erreur:['Oups. Mauvais article.','Aucune réclamation possible.'],cadeau:['Bon, ça va.','C’est cadeau. Mais arrête.'],
  toc:[['Hé.','On frappe avant d’entrer.'],['Doucement.','C’est du verre. Et je suis sensible.'],['Oui ?','Choisis un numéro.'],['On ne nourrit pas la machine.',''],['Tu veux un article,','ou juste de l’attention ?']],
  trappe:['La trappe est vide.','Comme promis : on ne rend pas la monnaie.'],
  monnaie:[['Pas de monnaie.','Jamais. Relis l’enseigne.'],['Tu cherches quoi ?','Il n’y a que des boutons.']],
  annule:['Annulé.','Lâche, mais prudent.'],
  epuise:[['Le %n ? Épuisé.','Depuis 1987.'],['Le %n est réservé.','À quelqu’un d’important.'],['Le %n est périmé.','Enfin, plus que le reste.'],['Pas de %n.','Lis les étiquettes. Elles sont jolies.'],['Le %n arrive.','Le camion est parti en 2009.']],
  codes:{69:['69.','Très spirituel.'],42:['42.','C’est la réponse. Mais quelle était la question ?'],20:['20 sur 20.','Merci. Toi, disons 12.'],'07':['James ?','On t’attend au buffet.'],66:['66.','Il en manque un. Ouf.'],18:['Les pompiers ?','Ils disent que ce n’est pas une urgence.'],51:['Le 51.','C’est au bar. Pas ici.'],88:['88.','Deux bonshommes de neige. Fondus.']},
  coupure:['Oups.','C’est toi qui as fait ça ?'],retour:['Tout va bien.','Enfin, je crois.'],
  technicien:['BONJOUR','CHEF'],technique:['DERNIÈRE VISITE : IL Y A 38 ANS … ARTICLES PÉRIMÉS : TOUS … MORAL DE LA MACHINE : MOYEN … MERCI D’ÊTRE LÀ … CADEAU'],
  jackpot:['Jackpot !','Tournée générale de câlins. Toute la pièce. Maintenant.']};
