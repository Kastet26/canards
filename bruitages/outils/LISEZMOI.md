# Outils du karaoké des bruitages

## Les images

Chaque film est une scène 3D calculée avec Blender en module Python (`pip install bpy pillow`), sans carte graphique.
Le décor et chaque élément mobile (têtes, bras, objets) sont rendus dans la même scène, avec la même lumière, puis animés par `../film.js`.

    ECH=1 SPP=128 python3 neige.py   /chemin/rendus/neige      # environ 13 minutes sur 4 cœurs
    ECH=1 SPP=128 python3 grenier.py /chemin/rendus/grenier
    ECH=1 SPP=128 python3 espace.py  /chemin/rendus/espace
    ECH=1 SPP=128 python3 usine.py   /chemin/rendus/usine       # les robots
    ECH=1 SPP=128 python3 bocal.py   /chemin/rendus/bocal       # les poissons rouges (le verre et l'eau : comptez 20 minutes)
    ECH=1 SPP=128 python3 desert.py  /chemin/rendus/desert      # les cactus
    python3 conv.py /chemin/rendus/neige neige                  # écrit ../img/neige/*.webp et calques.js
    ECH=1 SPP=96 python3 studio.py /chemin/studio.png           # l'image d'accueil

`ECH=.4 SPP=24` donne un essai en une minute. `QUOI=fond` ou `QUOI=calques`, et `NOMS=a,b`, refont seulement une partie.
Ce qui vit par-dessus l'image calculée est dessiné par `../film.js` : les yeux, les bouches, les éclairs, les bulles, et tout le chat du bocal (une ombre aux yeux brillants).
`compose.py dossier sortie.jpg calque1 calque2…` pose des calques sur le décor pour un coup d'œil. `kit.py` : les outils de modélisation.

## Les bancs

Il faut le site sur le port 8800 (`python3 -m http.server 8800` à la racine du dépôt) et un relais MQTT local sur 8899
(aedes : voir `salon/` dans les sources du projet). Playwright et Chromium doivent être installés.

    node vue.mjs grenier 2.5,12.2,19                # planche d'images d'un film, sans séance : /tmp/br/vue-grenier.jpg
    NT=6 FILMS=2 FILM=1 node tel.mjs                 # une séance entière avec six faux téléphones (FILM : numéro du premier film, de 0 à 5)
    NT=2 SANS_DIRECT=1 node tel.mjs                  # les voix passent par le relais, chiffrées
    NT=3 SANS_MICRO=1 ECRAN=mur TEXTE=libre node tel.mjs
    NT=3 RYTHME=1 node tel.mjs                       # le rythme rapide (1,3 par défaut)
    node debit.mjs                                   # lettres par seconde de chaque réplique : rien au-dessus de 11,5

Le faux micro de Chromium émet un bip à chaque demi-seconde : `tel.mjs` retrouve ces bips dans les prises reçues par l'écran
et affiche l'écart entre l'image et le son. Pendant la projection il envoie quelques réactions, et à la fin il affiche le palmarès avec les trophées. Les captures vont dans `/tmp/br` (ou `CAP=dossier`).
