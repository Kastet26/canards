/* Le magicien de poche : tout ce que dit le Grand Zéphyrin. C'est le fichier à modifier pour changer un mot.
   <b>…</b> met un mot en or. Les espaces devant ? ! : ; et dans les guillemets sont posées toutes seules (typo() de scene.js).
   Une liste entre crochets = plusieurs façons de le dire, une au hasard. {carte} est remplacé par le nom de la carte. */
const TEXTES = {
  /* au repos, sous la marque : une phrase toutes les dix secondes */
  repos: [
    'Approchez. Je suis petit, mais je lis dans les pensées.',
    'Pensez à une carte. Ne touchez à rien. Je m’occupe du reste.',
    'Dix-huit centimètres sous la toise, et pas un tour raté depuis 1905.',
    'On me dit trop petit pour être vu. On voit pourtant ma baguette.',
    'Un tour ? La cloche est là pour ça.',
  ],
  sonnez: { repos: 'Sonnez pour un tour', suite: 'Sonnez pour continuer', pret: 'Sonnez quand vous êtes prêts', arrive: 'Sonnez quand tout le monde est arrivé', fait: 'Sonnez quand c’est fait', stop: 'À 20 : sonnez !', reprise: 'Sonnez : je continue', encore: 'Sonnez pour un autre tour', dite: 'Sonnez quand la carte est dite' },
  programme: {
    coups: ['Les vingt coups', 'Votre carte, sans y toucher'],
    chemin: ['Le chemin du hasard', 'Chacun son départ'],
    parchemin: ['Le grimoire', 'Un nombre, une carte'],
  },

  /* ───── 1. Les vingt coups ───── */
  coups: {
    choisir: ['Treize cartes sur le tapis. Choisissez-en une <b>des yeux</b>, en secret.', 'Ne la montrez pas. Ne la touchez pas. Ne me dites rien.'],
    retenir: ['Retenez <b>sa valeur</b>, et <b>l’endroit</b> où elle est posée.', 'As = 1 · Valet = 11 · Dame = 12 · Roi = 13'],
    regle: ['Je vais frapper des cartes. Dans votre tête, partez de la valeur de votre carte et <b>ajoutez 1 à chaque coup</b>.', 'Votre carte est un 7 ? Premier coup : « 8 ». Deuxième coup : « 9 »… Une dame ? Premier coup : « 13 ».'],
    stop: ['Quand vous arrivez à <b>20</b>, criez « Stop ! » et sonnez la cloche.', 'Chacun peut jouer avec sa propre carte. Le premier arrivé à 20 sonne.'],
    compte: ['Comptez… À <b>20</b>, sonnez !', ''],
    arret: ['Stop. Ma baguette s’est arrêtée… <b>ici</b>.', 'Stop ! Plus personne ne bouge. Ma baguette est… <b>ici</b>.'],
    trouve: ['{carte} !', '{carte}. Évidemment.', 'C’était {carte}.'],
    apres: ['Je n’ai rien demandé. Vous n’avez rien dit. Et pourtant.', 'Ne me demandez pas comment. Je ne le dirai pas.', 'Elle n’avait pas bougé. Vous non plus.'],
    autres: ['Quelqu’un d’autre comptait ? <b>Gardez votre compte</b> : je reprends où je m’étais arrêté.', 'Sinon, ne touchez à rien : le tour se termine tout seul.'],
    reprise: ['Je reprends. À <b>20</b>, sonnez !', ''],
    tropTot: ['Déjà ? Personne ne peut être à 20 si tôt… Vous êtes partis trop vite.', 'Je retourne les cartes un instant : retrouvez la vôtre, puis on recommence.'],
    personne: ['Personne n’a sonné ? Le compte s’est perdu en route.', 'Je retourne les cartes : retrouvez la vôtre, et on recommence calmement.'],
    fin: ['Et voilà. Treize cartes, une baguette, et vos pensées grandes ouvertes.', ''],
  },

  /* ───── 2. Le chemin du hasard ───── */
  chemin: {
    enveloppe: ['Avant de commencer, j’écris quelque chose. Je le glisse dans cette enveloppe, et je la cachette.', 'Personne n’y touche jusqu’à la fin. Pas même moi.'],
    depart: ['Trente-six cartes. Choisissez en secret une carte de <b>la première rangée</b> : c’est votre départ.', 'Les cartes cerclées d’or. Chacun peut jouer, avec son propre départ.'],
    regle: ['Sa valeur vous dit de combien de cartes <b>avancer</b>, dans le sens de la lecture. Un 4 : avancez de 4 cartes. Un as : d’une seule.', 'Au bout d’une rangée, continuez au début de la suivante. Regardez…'],
    encore: ['Et recommencez depuis la carte où vous tombez. Encore, et encore.', 'Avec les yeux seulement. Ne touchez pas l’écran.'],
    fin: ['Quand il ne reste <b>plus assez de cartes</b> pour faire le saut entier, arrêtez-vous. Cette carte est la vôtre : retenez-la.', 'Prenez votre temps. Recomptez si vous voulez.'],
    bilan: ['Chacun son départ. Chacun son chemin. Personne ne m’a rien dit.', 'Et l’enveloppe est là depuis le début.'],
    ouvre: ['Ouvrons-la.', ''],
    lettre: 'Vous vous arrêterez sur {carte}.',
    trouve: ['{carte}. Tous les chemins y menaient.', '{carte}. C’était écrit.'],
    apres: ['Vous pouviez partir de n’importe où. Je le savais avant vous.', ''],
  },

  /* ───── 3. Le grimoire ───── */
  parchemin: {
    nombre: ['Pensez à un <b>nombre de deux chiffres</b>. N’importe lequel, de 10 à 99.', 'Gardez-le pour vous. Chacun peut avoir le sien.'],
    calcul: ['Additionnez ses deux chiffres, puis <b>retirez ce total</b> de votre nombre.', 'Exemple : 47. On fait 4 + 7 = 11, puis 47 − 11 = 36.'],
    cherche: ['Voici une page de mon grimoire. Cherchez-y <b>votre résultat</b>, et regardez la carte écrite à côté.', 'Retenez cette carte. Pensez-y très fort.'],
    ferme: ['Je range la page. Je n’ai rien vu, rien entendu. Regardez-moi bien…', ''],
    indices: { rouge: 'Je vois… du <b>rouge</b>.', noir: 'Je vois… du <b>noir</b>.', figure: 'Un visage. Une <b>figure</b>.', points: 'Des points. Une carte <b>sans visage</b>.' },
    trouve: ['{carte} !', 'Votre carte : {carte} !'],
    apres: ['Un nombre choisi librement, une page pleine de cartes. Et je tombe juste.', 'Votre nombre, je ne le connais toujours pas. Votre carte, si.'],
  },

  /* ───── le tour de l'assistant ───── */
  libre: {
    appel: ['Pour ce tour, il me faut quelqu’un. Vous. Oui, vous.', 'Pas besoin d’approcher : restez où vous êtes.'],
    pense: ['Pensez à <b>n’importe quelle carte</b> du jeu. Cinquante-deux cartes, aucune consigne.', 'Changez d’avis si vous voulez. Prenez la plus improbable.'],
    dites: ['Dites-la <b>à voix haute</b>, que tout le monde soit témoin.', 'Moi, je suis une tablette : je n’ai pas d’oreilles.'],
    cherche: ['Silence, je me concentre…', 'Une carte parmi cinquante-deux. Ne m’aidez pas.'],
    surprise: ['Chut ! Quelqu’un vient de nommer une carte. Je l’ai sentie passer.', 'Ne dites rien de plus.'],
    jeu: ['Avant votre arrivée, j’ai retourné <b>une seule carte</b> dans ce jeu.', 'Une seule. Regardez.'],
    trouve: ['{carte}.', '{carte}. La vôtre.'],
    apres: ['Cinquante-deux cartes, et une seule à l’envers.', 'J’ai un peu d’avance sur vous. Toujours.'],
    rate: ['Trop de bruit dans vos têtes : je n’entends plus rien.', 'Essayons autre chose.'],
  },

  merci: ['Merci, merci. Je salue, mais vous ne le voyez pas : je suis trop petit.', 'Un autre tour ? La cloche est là.', 'Gardez le secret. Surtout si vous ne l’avez pas compris.'],
};
if (typeof module !== 'undefined' && module.exports) module.exports = TEXTES;
