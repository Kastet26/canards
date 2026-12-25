# Le répondeur catastrophe : outils

Rien de ce dossier n'est chargé par le jeu. Il sert à refaire les images, à vérifier les textes et à essayer une partie sans invités.

## Vérifier les textes

    node verif.mjs

À lancer après toute retouche de `../textes.js`. Il contrôle la longueur des situations (la bêtise en 16 mots, l'annonce du répondeur en 18), les mots en double, et surtout qu'aucun mot imposé ne figure dans une situation : on l'entendrait dans tous les messages sans que personne l'ait vraiment placé.

## Les images (Blender)

Le décor est une vraie scène 3D : une console en noyer dans une entrée, un panneau de liège, un téléphone à fil et le répondeur à cassette « Mémo-Tél 90 » (marque inventée). Il est calculé une fois pour toutes avec Blender utilisé comme module Python (`pip install bpy`, sans carte graphique : environ dix minutes sur quatre cœurs).

    ECH=1 SPP=160 python3 entree.py /tmp/rendus          # tout : large.png, pres.png, bobine0 à 5, reperes.json
    ECH=1 SPP=160 QUOI=pres python3 entree.py /tmp/rendus # une seule vue (large, pres ou bobines)
    python3 conv.py /tmp/rendus ../img                    # webp + img/reperes.js

- `large` : toute l'entrée, avec le panneau de liège où l'écran épingle ses fiches. `pres` : gros plan sur le répondeur, pour la sonnerie, l'enregistrement et l'écoute.
- `bobine0` à `bobine5` : le logement de la cassette, moyeux tournés de dix degrés à chaque image. L'écran les enchaîne pour faire tourner la bande.
- `reperes.json` puis `img/reperes.js` : la place, en pixels d'une image 1920 × 1080, des segments de l'afficheur, des deux voyants, de la rampe « niveau » et de la cassette. Les chiffres et les voyants ne sont pas dans les images : `ecran.js` les allume par-dessus.
- `kit.py` : les aides communes (matières, lumières, rendu), reprises de `bruitages/outils/`.

Si l'on déplace la caméra ou la machine dans `entree.py`, il faut tout recalculer et relancer `conv.py` : les repères suivent, mais les fiches dessinées par `ecran.js` sont placées à la main sur le liège (cadre intérieur du panneau : de 300 à 1620 en largeur, de 78 à 664 en hauteur) et sur le mur du gros plan (au-dessus de 440).

## Le banc d'essai

Il faut le site sur le port 8800 (`python3 -m http.server 8800` à la racine du dépôt) et un relais MQTT local sur 8899 (aedes en websocket). Playwright ouvre l'écran et de vraies pages téléphone, avec un faux micro.

    NT=3 node tel.mjs                                 # une manche à trois téléphones
    NT=6 NIVEAU=3 APPELS=6 ECRAN=mur node tel.mjs     # six messages, mots tordus
    NT=3 NIVEAU=3 PANNES=1 node tel.mjs               # avec le réglage « Le répondeur déforme les voix »
    NT=4 SANS_DIRECT=1 PERTE=0.4 node tel.mjs         # un relais qui perd 40 % des morceaux de voix : tout doit arriver quand même
    NT=3 LOIN=1 node tel.mjs                          # liaison directe « par Internet » : son allégé (ADPCM à 24 kHz)
    NT=12 MANCHES=1 APPELS=6 SANS_DIRECT=1 node tel.mjs  # les voix passent par le relais, chiffrées
    NT=4 SANS_MICRO=3 MUET=1 TARD=1 node tel.mjs      # un téléphone sans micro, un micro muet, un retardataire
    NT=1 node tel.mjs                                 # seul : l'auteur juge lui-même ses mots

Variables : `NT`, `MANCHES`, `DUREE`, `APPELS`, `NIVEAU`, `PANNES` (0 par défaut), `PERTE`, `LOIN`, `VW` et `VH` (taille de l'écran), `ECRAN=mur|sol`, `SANS_DIRECT`, `SANS_MICRO=k`, `MUET=k`, `TARD`, `CAP` (dossier des captures, `/tmp/rp/cap` par défaut).

Le faux micro émet un bip à chaque demi-seconde de l'heure de l'ordinateur. `tel.mjs` retrouve ces bips dans les messages reçus par l'écran, ce qui mesure le décalage entre le début officiel de l'enregistrement (la fin du bip du répondeur) et ce que le téléphone a gardé : une trentaine de millisecondes au banc. Un téléphone sur deux raccroche avant la fin, pour essayer les deux fins d'enregistrement.

Le banc affiche aussi, pour chaque téléphone, le nombre d'envois qu'il a fallu (« essais d'envoi ») et ce que l'écran a fini par recevoir.

Ce que le banc ne dit pas : le micro d'un vrai téléphone (autorisation, niveau), l'écho de la pièce quand tout le monde parle en même temps, le rendu des voix dans les enceintes.
