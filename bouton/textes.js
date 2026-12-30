/* Le bouton interdit : tout ce qu'il dit. Des phrases courtes, lisibles de loin, sans accord au masculin ou au féminin : il ne sait pas qui appuie.
   Pour en ajouter : une phrase de plus dans la bonne liste. Un tableau [grand texte, petit texte] affiche les deux ; %n est le nombre d'appuis. */
'use strict';
const TEXTES={
  /* au repos, entre deux « NE PAS APPUYER » */
  repos:['N’y pense même pas.','Je te vois.','Toi, là. Non.','Passe ton chemin.','C’est écrit dessus, pourtant.','Je ne suis pas un interrupteur.','Va plutôt danser.','Il ne se passera rien. Enfin, presque.',
    ['Regarde ailleurs.','Le buffet, par exemple.'],['Ne touche pas.','Même avec le coude.'],['Ce bouton est décoratif.','C’est faux, mais fais comme si.'],['Tu hésites.','C’est déjà trop.'],
    ['Quelqu’un va craquer.','Je le sens.'],['On dit que le dernier qui a appuyé','n’a jamais retrouvé son verre.'],['Tout allait bien','jusqu’à ce que tu me regardes.'],['Les mains dans les poches.','Merci.']],
  /* %d : les minutes sans appui */
  seul:[['%d minutes sans appui.','Je suis fier de vous. Et un peu seul.'],['Personne depuis %d minutes.','Je m’inquiète, en fait.'],['%d minutes de calme.','Ça ne peut pas durer.']],
  debut:[['Tu as appuyé.','C’était pourtant écrit.'],['Je t’aurai prévenu.','La prochaine fois, il se passe quelque chose.'],['Encore toi ?','Ou alors vous êtes plusieurs. C’est pire.']],
  /* il supplie, de plus en plus vexé selon l'insistance */
  poli:['N’appuie pas, s’il te plaît.','Je demande gentiment.',['Merci de ne pas recommencer.','Cordialement, le bouton.'],['Aïe.','Non, ça ne fait pas mal. Mais quand même.'],['On avait dit non.','Enfin, moi, j’avais dit non.'],
    ['C’est noté.','J’ai un carnet.'],['Tu te sens mieux ?','Moi, non.'],['Bon.','On oublie, et on n’en parle plus.'],['Appui n° %n.','Je tiens les comptes.'],['Tu voulais voir ?','Voilà. Tu as vu.'],['Bravo.','Ce n’était pas un compliment.']],
  agace:['Je t’aurai prévenu.',['Encore ?','Il y a d’autres choses à faire dans cette maison.'],['Tu insistes.','Je le dirai à tout le monde.'],['Tu lis, parfois ?','C’est écrit en grand.'],['Ça fait %n.','%n fois que je dis non.'],['Arrête.','Vraiment.'],
    ['Je connais ton doigt, maintenant.','Je le reconnaîtrais entre mille.'],['Tu as les doigts gras.','Je dis ça, je dis rien.'],['Continue comme ça','et j’éteins la lumière.'],['Qui t’a élevé comme ça ?','Je veux un nom.'],['Je compte jusqu’à trois.','Un… deux… oh, et puis zut.']],
  vexe:[['C’est du harcèlement.','J’ai des témoins.'],['Très bien.','Je m’en souviendrai.'],['Tu n’as donc aucune volonté ?','Question sincère.'],['Je rêvais d’être un ascenseur.','Eux, au moins, on les remercie.'],['Mais lâche-moi !','LÂCHE-MOI.'],['%n fois.','%n fois, et toujours pas honte.'],
    ['Je démissionne.','À compter de demain.'],['Ma mère était une sonnette.','Elle m’avait prévenu.'],['Tu appuies, tu appuies,','et après tu t’étonnes.'],['Encore un appui','et je raconte tout à ta famille.']],
  /* il fuit */
  fuit:['Non non non.','Raté.','Trop lent.','Presque.','Par ici !','Tu fatigues ?'],fuitDebut:[['Attrape-moi.','Si tu peux.'],['Cette fois, je me sauve.','']],
  fuitPris:[['Bon. Tu m’as eu.','Vas-y, appuie. Une fois.'],['D’accord, d’accord.','Je me rends.']],fuitFin:[['Voilà.','Content de toi ?'],['Tout ça pour ça.','']],fuitLasse:['Tu abandonnes ?','Sage décision.'],
  /* il se dédouble */
  double:[['Suis bien le vrai.','Il n’y en a qu’un.'],['On fait un jeu ?','Garde l’œil sur moi.']],doubleQui:['Lequel est le vrai ?','Un seul essai.'],doubleOui:[['Bien vu.','Ça ne se reproduira pas.'],['Pas mal.','Tu as triché, avoue.']],doubleNon:[['Perdu.','C’était l’autre.'],['Raté.','Et ça mérite un gage.']],doubleLasse:['Trop tard.','Ils sont rentrés.'],
  /* il se déguise */
  deguise:[['Bouton autorisé.','Celui-ci, tu peux. Vraiment.'],['Appuie ici pour annuler.','Tous tes appuis seront oubliés.'],['Bouton gentil.','Il n’a jamais fait de mal à personne.']],deguisePris:[['Et tu m’as cru.','C’était moi. C’est toujours moi.'],['Surprise.','Le vert, c’est du maquillage.']],deguiseLasse:['Méfiance ? Bien.','Tu apprends.'],
  annule:[['Voulez-vous vraiment appuyer ?','Oui','Non'],['C’est votre dernier mot ?','Oui','Attendez…'],['Vos parents sont-ils au courant ?','Oui','Quels parents ?'],['Voulez-vous annuler l’annulation ?','Annuler','Ne pas annuler'],['Avez-vous lu les conditions ?','Évidemment','J’ai menti'],['Regrettez-vous ?','Un peu','Jamais']],
  annuleFin:[['Réponse enregistrée.','Elle sera retenue contre toi.'],['Merci.','Un conseiller va te juger dans un instant.'],['Trop tard.','C’était déjà fait.']],
  /* il boude */
  boude:['Je boude.','Reviens dans %d secondes.'],boudePlus:['Trois de plus.','Tu l’as cherché.','Je suis têtu.','Ça repart.'],boudeFin:[['Bon. Je suis calme.','Ne recommence pas.'],['Tu m’as manqué.','Non, je plaisante.']],
  /* la cloche de verre */
  cloche:[['J’ai fait installer une protection.','Verre blindé. Inutile d’essayer.']],clocheCoups:['Non.','Tu vas l’abîmer.','C’est du solide, je te dis.','Euh…','Attends. Attends !'],clocheCasse:[['Quatre cents euros.','La cloche. Quatre cents euros.'],['Bravo.','On marche pieds nus, ici.']],clocheLasse:['Tu vois ?','La sécurité, ça paie.'],
  /* la fausse panne */
  panne:['Qui a fait ça ?','Arrêt dans %d'],panneTouche:['Arrête d’appuyer !','Tu aggraves !','Mais enfin !'],panneFin:[['Rien.','Mais tu as fait une de ces têtes.'],['Je plaisante.','L’écran va très bien. Et toi ?']],
  /* le noir total, la dénonciation */
  noirAvant:[['Tu l’auras voulu.',''],['Et maintenant ?',''],['Très bien.','']],noirApres:[['Tout le monde est là ?','Comptez-vous.'],['C’était toi.','Tout le monde le sait, maintenant.'],['Ne me force pas à recommencer.','']],noirYeux:['Chut.','Je vous vois tous.','Lequel a appuyé ?','Ne bougez plus.'],
  denonce:['Quelqu’un a appuyé.','Son doigt est encore sur la tablette.'],denonceFin:[['Regardez bien son visage.','Et maintenant, son gage.']],
  /* la bougie */
  bougie:['Surtout, ne souffle pas.','Vraiment pas. Même un peu.'],bougieDoigts:['Surtout, ne pince pas la mèche.','Il paraît que ça éteint tout.'],bougieAide:[['Elle éclaire toute la maison.','Souffler dessus serait une bêtise.'],['On m’a dit que ça éteignait tout.','Tout.']],bougiePince:['Surtout, ne pince pas la mèche','avec les doigts. Ça marche aussi.'],bougieAideDoigts:['Ni avec la bouche, ni avec les doigts.','Une bougie, ça se respecte.'],
  bougieSouffle:['Bravo.','Tu as éteint toute la maison.'],bougieSeule:['Bravo.','Il fait tout noir.'],bougieRevient:[['C’est une bougie farceuse.','Elle se rallume toute seule.']],bougieEncore:['Encore ?!','Mais quel souffle.'],bougieLasse:['Personne n’a soufflé.','Décevant, mais sage.'],
  /* la fin approche, le grand final */
  bientot:['Plus que dix.','À %f, il se passe quelque chose.'],veille:['Plus qu’un.','Non. N’appuie pas. Je t’en supplie.'],final:['%f.','Voilà. C’est fait.'],finalBoum:['%f appuis, zéro volonté.','Bravo à toutes et à tous.'],finalTrinque:['Tout le monde lève son verre.','Même celui qui n’a pas appuyé. Surtout lui.'],finalRetour:['Je suis toujours là.','On recommence ?'],
  /* le 31 décembre */
  minuitAvant:'Pour une fois, regardez ailleurs.',minuitPas:[['Pas maintenant.','Regarde l’heure.'],['Ah non.','Va embrasser quelqu’un.'],['Même moi, je respecte ça.','']],annee:['Bonne année %a !','De la part du bouton.'],premier:['Première bêtise de %a.','Ça promet.'],
  /* le %n que l'on dit à voix haute ; h : l'heure de pointe */
  bilan:['Heure de pointe : %h.','Premier appui à %p.']};

/* les gages : [pour qui, le texte, la pose du mannequin (POSES de lib/alertes.js)]. toi : qui a appuyé ; voisin ; tous ; aveu : à dire à voix haute */
const GAGES=[
  ['toi','Danse dix secondes sans musique. Avec conviction.','chanteur'],['toi','Traverse la pièce au ralenti, comme dans un film.','moonwalk'],['toi','Fais une révérence à la prochaine personne qui passe.','salut'],
  ['toi','Garde les bras en l’air jusqu’à ce que quelqu’un te demande pourquoi.','saute'],['toi','Présente-moi des excuses. À voix haute. Les mains jointes.','honte'],['toi','Parle comme un robot jusqu’à ton prochain verre.','robot'],
  ['toi','Tiens sur une jambe pendant que quelqu’un compte jusqu’à quinze.','heron'],['toi','Montre tes muscles à la première personne que tu croises.','muscles'],['toi','Fais le pingouin jusqu’au buffet, et retour.','pingouin'],
  ['toi','Solo de guitare imaginaire. À genoux, c’est mieux.','guitare'],['toi','Monte la garde devant moi pendant trente secondes. Personne n’appuie.','garde'],['toi','Imite le bruit que tu fais en ronflant. Précisément.','mime'],
  ['toi','Fais la statue jusqu’à ce que quelqu’un remarque.','statue'],['toi','Appelle tout le monde « Votre Majesté » pendant cinq minutes.','salut'],['toi','Prends un selfie avec moi. J’ai mon bon profil.','selfie'],
  ['voisin','La personne à ta droite imite un animal. À toi de choisir lequel.','pattes'],['voisin','La personne à ta gauche te fait un compliment. Un vrai.','coeur'],['voisin','Quelqu’un derrière toi doit danser. Tu n’y es pour rien.','ballerine'],
  ['voisin','Désigne quelqu’un : dix squats. C’est injuste, je sais.','sumo'],['voisin','La dernière personne arrivée t’apporte à boire.','serveur'],['voisin','Fais un câlin à la personne la plus proche. Demande avant.','calin'],
  ['voisin','Ton voisin choisit ton gage. Bon courage.','mime'],['voisin','Trouve quelqu’un qui n’a pas encore appuyé, et amène-le-moi.','main'],
  ['tous','Tout le monde lève la main. Le dernier fait la vaisselle.','main'],['tous','Plus personne ne parle pendant dix secondes. Le premier qui rit a perdu.','statue'],['tous','Tout le monde s’applaudit. Vous le méritez, sauf un.','saute'],
  ['tous','Dab général. Maintenant. Oui, toi aussi.','dab'],['tous','Tout le monde change de place.','pingouin'],['tous','Portez un toast au bouton. C’est la moindre des choses.','toast'],['tous','Tout le monde nage sur place pendant cinq secondes.','nage'],
  ['aveu','Avoue la dernière chose que tu as cassée sans le dire.','honte'],['aveu','Avoue la chanson que tu écoutes en cachette.','chanteur'],['aveu','Avoue ce que tu as pensé du dernier cadeau reçu.','honte'],['aveu','Avoue ton plus beau plat raté.','serveur'],
  ['aveu','Avoue à qui tu as menti aujourd’hui. Même un petit mensonge.','honte'],['aveu','Avoue la résolution que tu ne tiendras pas.','muscles'],['aveu','Avoue le nombre d’heures que tu passes sur ton téléphone.','selfie'],['aveu','Avoue ce que tu cherchais en venant ici.','mime']];
const POUR={toi:'Gage pour toi',voisin:'Gage pour ton voisin',tous:'Gage pour tout le monde',aveu:'Un aveu, à voix haute'};
