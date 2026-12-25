# La boîte à rythmes : outils

Rien ici n'est chargé par le jeu. Ce dossier sert à refaire l'image de la machine et à essayer le jeu sans invités.

## L'image de la machine

Image calculée avec Blender utilisé comme module Python (`pip install bpy pillow numpy`), rendu Cycles sur processeur.

- `kit.py` : petites fonctions de scène (matières, formes, lampes, caméra, repères à l'écran). Copie de `bruitages/outils/kit.py`.
- `machine.py` : la scène. La machine est dessinée dans un cadre de 1920 × 1080 (les mêmes pixels que le jeu), l'image fait 1920 × 1440
  pour laisser voir un peu de bureau en haut et en bas sur un écran 4:3. Passes : `QUOI=fond` (l'image), `QUOI=pads` (douze passes, une
  par pad allumé, lumières éteintes), `QUOI=papier` (la feuille du QR code), `QUOI=tout`. `ECH=.5 SPP=24` pour un essai rapide
  (30 s), `ECH=1 SPP=160` pour la vraie image (5 min sur 4 cœurs). `POLICES` : dossier des polices en .ttf pour la sérigraphie.
  Sorties : `fond.png`, `pad-0.png` … `pad-11.png`, `papier.png`, `reperes.json` (où tombe chaque pad, chaque écran, en pixels).
- `conv.py dossier-des-rendus` : écrit `../img/fond.webp`, `../img/pads.webp` (les douze lueurs en une planche), `../img/papier.webp`
  et `../img/reperes.js`.

Le jeu assemble ensuite tout en canvas 2D : le caoutchouc d'un pad est teinté à la couleur du joueur, sa lueur est ajoutée
par-dessus (elle déborde sur la façade, comme une vraie lumière), les textes s'écrivent dans les écrans de la machine.

## Les bancs

Il faut le site servi sur le port 8800 depuis la racine du dépôt (`python3 -m http.server 8800`), un relais MQTT local en websocket sur
le port 8899 (aedes, voir `sources/salon/bancs/broker.mjs` dans le dossier du projet) et Playwright.

- `tel.mjs` : une session entière avec de vraies pages téléphone et un faux micro qui fabrique un son de bouche à chaque prise.
  `NT=3 NM=1 node tel.mjs`. Variables en tête du fichier (nombre de téléphones, relais chiffré seul, micro refusé, prise ratée,
  pièce bruyante, téléphone en retard, écran 4:3, mur…). Il affiche pour chaque piste la durée du son gardé et la note trouvée, le
  nombre de frappes reçues pendant le bœuf, et compare l'horloge du son à celle de l'ordinateur (1,000 = le calcul du son suit).
- `son.mjs` : calcule un morceau entier hors du temps et écrit le fichier WAV, pour l'écouter ou le mesurer.
  `STYLE=tous NB=12 node son.mjs /tmp/son`. `vide.html` est la page vide qu'il charge.
- `mesure.py fichier.wav` : mesure un fichier écrit par `son.mjs` (crête, niveau de chaque partie du morceau, part du grave et de l'aigu).

## Retoucher

- Les mots à enregistrer, les conseils, les slogans, les consignes de danse, les rythmes : `../morceaux.js`.
- Le volume de chaque son, l'écho, la salle, l'accompagnement : `../machine.js` (table `REGL` en tête).
- Les durées (temps d'enregistrement, vote) : en tête de `../ecran.js`. Le seuil du micro : en tête de `../manette.js`.
