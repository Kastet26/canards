# Outils du bar

## Les photos des verres

Blender en module Python (`pip install bpy`, rendu Cycles sur le processeur, environ une minute par verre en 760 px) et `numpy`, `pillow`.

1. `python3 textures.py <dossier tex>` : les textures des garnitures (agrumes, menthe, concombre, ananas), dessinées par le calcul.
2. `python3 verres.py <dossier tex> <dossier de sortie> [taille] [échantillons] [clés…]` : un PNG par boisson de `cocktails.py`. Sans clé, tout ce qui manque encore dans le dossier ; avec des clés, seulement celles-là. Exemple : `python3 verres.py tex out 760 80 spritz mojito`. Pour un essai rapide : `300 20`.
3. `python3 images.py <dossier des rendus>` : écrit `../img/<clé>.webp` (720), `../img/p/<clé>.webp` (300, pour les listes) et `../teintes.js`.
4. `python3 icones.py <dossier des rendus>` : les icônes de l'application et la vignette de l'accueil viennent des mêmes rendus.

Pour ajouter une boisson : une entrée dans `../carte.js` (nom, doses, gestes, ce qu'il faut au bar) et une entrée de même clé dans `cocktails.py` (verre, couleur du papier, liquide, glace, garnitures), puis les étapes 2 et 3 pour cette clé.

`verres.py` : les formes de verres sont des profils tournés (`VERRES`), le liquide épouse l'intérieur, la lumière est un soleil rasant venu de l'arrière gauche. Les ombres traversent le verre et le liquide (`ombre()`), ce qui donne les taches colorées au sol.

## Les essais

Node avec Playwright, site servi sur le port 8800 (`python3 -m http.server 8800` à la racine du dépôt), relais MQTT local en websocket sur le port 8899 (`broker.mjs` des bancs du salon).

- `tbar.mjs` : un écran, trois téléphones, une télé qui recopie. Commander, prendre, prêt, servi, annuler, bouteille vide, soirée sans alcool, commande depuis l'écran, pages rechargées. `CAP=1` garde des captures.
- `tmise.mjs` : l'écran sur neuf formats, noms courts et très longs, rien ne déborde ni ne se chevauche.
- `tcarte.mjs` : l'atelier de la carte (`../atelier.js`). L'hôte ajoute, modifie et retire des ingrédients et des boissons ; un téléphone et une télé qui recopie suivent ; carte gardée après rechargement ; carte d'origine retrouvée.
