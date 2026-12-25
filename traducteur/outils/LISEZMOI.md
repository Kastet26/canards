# Outils du Traducteur en direct

## L'image de la salle

La salle du sommet est une scène 3D calculée avec Blender en module Python (`pip install bpy pillow numpy`), sans carte graphique
(sous Linux il faut aussi `libegl1 libgl1`). Une seule vue, mais une image par lumière (ambiance, mur d'images, pupitre, cabine,
flashs) : l'écran les additionne et les dose en direct, ce qui allume le pupitre quand l'orateur parle et la cabine quand
l'interprète traduit.

    SPP=220 ECH=1 python3 salle.py /chemin/rendu          # environ 6 minutes 30 sur 4 cœurs
    python3 melange.py apercu /chemin/rendu apercu.jpg     # toutes les lumières allumées, pour un coup d'œil
    python3 melange.py images /chemin/rendu ../img         # écrit ../img/*.webp et ../img/salle.js

`ECH=.5 SPP=40` donne un essai en une minute. `salle.js` dit où sont le mur d'images, l'enseigne et la vitre de la cabine dans
l'image : `ecran.js` y dessine le texte. Les drapeaux du décor sont inventés (liste `DRAPEAUX` de `salle.py`), comme ceux des
pays du jeu, dessinés par `ecran.js` (`etoffe`). `kit.py` : les outils de modélisation.

## Le banc

Il faut le site sur le port 8800 (`python3 -m http.server 8800` à la racine du dépôt) et un relais MQTT local sur 8899
(aedes : voir `salon/` dans les sources du projet). Playwright et Chromium doivent être installés.

    NT=4 node tel.mjs                                  # quatre faux téléphones, un discours chacun
    NT=1 PHRASES=2 DISCOURS=1 node tel.mjs             # seul : on parle puis on se traduit soi-même
    NT=3 SANS_DIRECT=1 node tel.mjs                    # les voix passent par le relais, chiffrées
    NT=3 SANS_MICRO=1 node tel.mjs                     # l'orateur du premier discours n'a pas de micro
    NT=3 PASSE=1 node tel.mjs                          # personne ne touche « J'ai fini » : les durées maximales font avancer
    NT=6 DEPART=1 node tel.mjs                         # un téléphone s'en va pendant le deuxième discours
    NT=3 SANS_DIRECT=1 PERTE=0.25 node tel.mjs         # le relais perd un quart des morceaux de voix : tout doit arriver quand même
    NT=3 FAIBLE=0.02 node tel.mjs                      # micros 50 fois plus faibles : voix au même niveau, sous-titres corrects
    NT=3 DIRECT_MUET=1 node tel.mjs                    # liaison directe ouverte mais muette : les voix repassent par le relais

Le faux micro « parle » par syllabes (des bouffées de son groupées en mots) : le banc affiche la transcription que l'écran en
tire, les prises reçues avec leur durée et leur niveau (« niv », autour de 0,07 quand tout va bien ; « vide » ou « - » = prise
perdue), les notes, le titre du journal. Les captures vont dans `/tmp/tr` (ou `CAP=dossier`).
Autres variables : `DISCOURS`, `PHRASES`, `MOTS=0`, `CONSIGNES=0`, `JOURNAL=0`, `ECRAN=mur|sol`, `VW`, `VH`, `DPR`, `REJOUE=1`.
