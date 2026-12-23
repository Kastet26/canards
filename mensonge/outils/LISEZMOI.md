# Outils du « Détecteur de mensonges »

## L'image de la machine

`machine.py <normal|rouge|vert> <largeur> <échantillons> [fichier]` calcule la machine sur son bureau, avec Blender utilisé comme module Python (`pip install bpy pillow fonttools brotli`, rendu Cycles sur processeur, environ 9 minutes par image en `2700 64` sur quatre cœurs). `kit.py` est celui de `manoir/outils/`. `conv.py <dossier>` convertit les trois images en WebP dans `mensonge/img/`.

La façade est exactement face à la caméra, donc rien n'y est déformé : `machine.js` dessine l'aiguille, l'encre et les lampes par-dessus avec les mêmes unités (l'image couvre 15 sur 11, centre en 0, 0). Si un élément bouge dans `machine.py`, corriger `CAD`, `JAUGE`, `PAP` et `LAMPES` en tête de `machine.js`.

## Les bancs d'essai

Il faut le site servi sur 8800 (`python3 -m http.server 8800` à la racine du dépôt) et un relais MQTT local sur 8899 (aedes en WebSocket).

- `cap.mjs` : captures de l'écran, état par état, avec de faux joueurs (`S`, `N`, `V=1|0`, `ECRAN=mur|sol`, `VW`, `VH`, `DOS`).
- `logique.mjs` : les règles sans téléphone (départ, secret gardé, points, joker, retardataire, fuite du suspect, sondage, relance).
- `tel.mjs` : une partie entière avec de vraies pages de téléphone et des robots (`NT`, `ECRAN`, `REG` en JSON, `ARRIVE=1`, `DEPART=1`, `DIRECT=0`, `PHOTO=dossier`, `MAXI` en secondes).

À 10 ou 12 téléphones, garder `VIT=1.4` et `MAXI=330` : l'horloge accélérée fait sinon passer pour absents des téléphones qui répondent trop lentement au banc (l'écran attend 12 secondes de jeu sans nouvelles).
