/* Les Oscars de la soirée : les catégories, les discours imposés et les petites phrases.
   Chaque catégorie a un titre de cinéma (ti), ce qu'elle récompense vraiment (de) et son pictogramme (ic, voir icones.js).
   Règle de la maison : on rit AVEC les gens, jamais d'eux. Toute la famille joue, enfants compris. */
(function(){
const CATEGORIES=[
 {id:'comedie',ti:'Meilleure comédie',de:'A le plus fait rire la salle ce soir',ic:'drama-masks'},
 {id:'horreur',ti:'Meilleur film d’horreur',de:'La blague la plus nulle de la soirée (et on en redemande)',ic:'ghost'},
 {id:'choregraphie',ti:'Meilleure chorégraphie',de:'Le plus beau déhanché sur la piste',ic:'ballerina-shoes'},
 {id:'second',ti:'Meilleur second rôle',de:'Toujours là pour aider, servir ou débarrasser',ic:'shaking-hands'},
 {id:'costumes',ti:'Meilleurs costumes',de:'La tenue la plus classe de la soirée',ic:'bow-tie'},
 {id:'bande',ti:'Meilleure bande originale',de:'La plus belle voix… ou la plus courageuse',ic:'microphone'},
 {id:'effets',ti:'Meilleurs effets spéciaux',de:'Le geste, la grimace ou le tour le plus spectaculaire',ic:'sparkles'},
 {id:'cascade',ti:'Meilleure cascade',de:'La glissade, la chute ou le rattrapage du siècle',ic:'banana-peel'},
 {id:'scenario',ti:'Meilleur scénario',de:'La meilleure histoire racontée ce soir',ic:'scroll-quill'},
 {id:'animalier',ti:'Meilleur documentaire animalier',de:'L’appétit le plus féroce autour du buffet',ic:'lion'},
 {id:'catastrophe',ti:'Meilleur film catastrophe',de:'Le verre renversé, la tache, la gaffe magnifique',ic:'spill'},
 {id:'action',ti:'Meilleur film d’action',de:'L’énergie inépuisable de la soirée',ic:'rocket'},
 {id:'romance',ti:'Meilleur film romantique',de:'Le plus grand distributeur de câlins',ic:'glass-heart'},
 {id:'suspense',ti:'Meilleur suspense',de:'Celle ou celui qu’on a le plus attendu ce soir',ic:'hourglass'},
 {id:'imitation',ti:'Meilleure imitation',de:'L’imitation qui a fait mouche',ic:'parrot-head'},
 {id:'fiction',ti:'Meilleur film de science-fiction',de:'L’idée la plus folle entendue ce soir',ic:'ufo'},
 {id:'photo',ti:'Meilleure photographie',de:'Reine ou roi des photos et des selfies',ic:'photo-camera'},
 {id:'son',ti:'Meilleur son',de:'Le rire le plus contagieux',ic:'megaphone'},
 {id:'espoir',ti:'Meilleur espoir',de:'Le jeune talent qui a brillé ce soir',ic:'sprout'},
 {id:'maquillage',ti:'Meilleur maquillage',de:'La plus belle moustache de chocolat (ou de sauce)',ic:'mustache'},
 {id:'mise',ti:'Meilleure mise en scène',de:'Celle ou celui qui a tout organisé',ic:'clapperboard'},
 {id:'western',ti:'Meilleur western',de:'Le duel le plus acharné aux jeux de la soirée',ic:'cowboy-boot'},
 {id:'aventure',ti:'Meilleur film d’aventure',de:'A fait le plus long voyage pour être là',ic:'compass'},
 {id:'anime',ti:'Meilleur dessin animé',de:'La plus belle grimace',ic:'jester-hat'},
 {id:'musicale',ti:'Meilleure comédie musicale',de:'Chante et danse en même temps, sans prévenir',ic:'musical-notes'},
 {id:'replique',ti:'Meilleure réplique',de:'La phrase culte de la soirée',ic:'chat-bubble'},
 {id:'policier',ti:'Meilleur film policier',de:'Rien ne lui échappe : le fin limier de la soirée',ic:'magnifying-glass'},
 {id:'peplum',ti:'Meilleur péplum',de:'Lève son verre plus vite que son ombre',ic:'glass-celebration'},
 {id:'cuisine',ti:'Meilleure recette',de:'Le plat qu’on redemande',ic:'chef-toque'},
 {id:'programmation',ti:'Meilleure programmation',de:'Ses chansons ont rempli la piste',ic:'headphones'},
 {id:'sourire',ti:'Prix du public',de:'Le sourire de la soirée',ic:'sun'},
 {id:'fete',ti:'Meilleur film de fête',de:'L’esprit de fête incarné',ic:'party-popper'}];
/* une catégorie proposée par un invité prend un de ces pictogrammes */
const IC_LIBRES=['star-medal','laurel-crown','trophy-cup','ribbon-medal','crown','film-strip','popcorn','ticket'];
/* le prix final, calculé : le plus de voix reçues, toutes catégories confondues */
const GRAND_PRIX={id:'grandprix',ti:'Grand Prix de la soirée',de:'Le plus de voix, toutes catégories confondues',ic:'laurels-trophy'};

/* Les discours imposés : le lauréat a une vingtaine de secondes. Chacun a son pictogramme. */
const DISCOURS=[
 ['Remercie ta mère, ton chat et ton boulanger','cat'],
 ['Chuchote ton discours, comme un secret','silence'],
 ['Fais semblant de pleurer de joie','tear-tracks'],
 ['Parle comme un commentateur de foot','soccer-ball'],
 ['Remercie trois personnes en les montrant du doigt','pointing'],
 ['Chante ton discours','sing'],
 ['Discours façon robot','vintage-robot'],
 ['Fais-le avec l’accent de ton choix','globe'],
 ['Ta statuette imaginaire pèse une tonne : montre-le','weight-lifting-up'],
 ['Tu n’as droit qu’à dix mots. Compte bien.','stopwatch'],
 ['Dédie ta statuette à un objet de la pièce','armchair'],
 ['Discours au ralenti','snail'],
 ['Discours en accéléré','rabbit'],
 ['Tu as oublié ton texte : improvise sur le fromage','cheese-wedge'],
 ['Salue la foule comme une reine','queen-crown'],
 ['Envoie des baisers à tout le monde avant de parler','lips'],
 ['Parle comme un pirate','pirate-hat'],
 ['Répète trois fois que tu ne t’y attendais PAS DU TOUT','screaming'],
 ['Raconte ton entraînement secret pour ce prix','strong'],
 ['Fais ton discours sur un pied','flamingo'],
 ['Termine chaque phrase par « et vive la fête ! »','party-flags'],
 ['Tout ton discours d’un seul souffle','balloons'],
 ['Mime ton discours : pas un mot','drama-masks'],
 ['Annonce-le comme la météo de demain','sun-cloud'],
 ['Remercie le buffet, plat par plat','knife-fork'],
 ['Fais applaudir quelqu’un d’autre que toi','thumb-up'],
 ['Voix grave de bande-annonce obligatoire','film-projector'],
 ['Prends la pose du vainqueur et tiens-la dix secondes','podium-winner'],
 ['Parle comme un super-héros qui vient de sauver la ville','cape'],
 ['Commence par « Je serai bref »… puis ne le sois pas','scroll-unfurled'],
 ['Fais ton discours en dansant','ballerina-shoes'],
 ['Parle comme si tu étais très, très fatigué','night-sleep']];

/* ce que dit le mur pendant la soirée, selon l'état d'une catégorie (jamais de nom : le secret tient jusqu'à l'enveloppe) */
const TENSION={vide:'Aucun vote pour l’instant : à vous de jouer',un:'Un premier nom est sorti du chapeau',egal:'Égalité parfaite en tête !',serre:'Ça se joue à une voix',favori:'Un favori se détache…',ouvert:'Rien n’est joué'};
const O={CATEGORIES,IC_LIBRES,GRAND_PRIX,DISCOURS,TENSION};
if(typeof module!=='undefined')module.exports=O;else window.OSCARS_TEXTES=O;
})();
