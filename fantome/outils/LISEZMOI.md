# Le fantôme de la maison : les outils

Rien de ce dossier n'est chargé par le jeu. Il sert à refaire les images des pièces et à vérifier le jeu.

## Les images des pièces (Blender)

Il faut Blender en module Python (`pip install bpy`), `numpy`, `Pillow` et `OpenEXR`. Le rendu se fait sur le processeur, avec Cycles.

1. `piece.py` modèle une pièce et la calcule. Les lumières sont séparées en cinq groupes (la lune, le feu et les bougies, trois lueurs de fantôme à gauche, au centre et à droite) : une image EXR par groupe, plus la carte des six cachettes.

   ```
   PIECE=salon ECH=1 SPP=160 python3 piece.py /tmp/rendus      # salon, biblio, chambre ou cave
   PIECE=cave ECH=.5 SPP=24 APERCU=1 python3 piece.py /tmp/apercu   # une seule image, en une demi-minute, pour juger
   ```

   Les pièces au mur sont en 2560 × 1072 (le format d'un écran très large : sur une télé 16/9, le jeu rogne les côtés, où il n'y a pas de cachette). La cave est vue du plafond, en 1920 × 1080, pour l'image au sol : ses cachettes tiennent entre 21 % et 88 % de la hauteur, parce que le jeu écrit en haut de l'image et rappelle le titre en bas, à l'envers.

2. `melange.py images /tmp/rendus salon ../img` range dans `img/` une image par groupe de lumières, les silhouettes des cachettes et une vignette par cachette pour les téléphones. `melange.py apercu …` fabrique un mélange coloré pour juger un rendu.

3. `finition.py /tmp/rendus ../img` écrit `img/pieces.js` (place des cachettes, échelles de lumière) et la petite vue de chaque pièce. À relancer après chaque pièce refaite.

`kit.py` réunit les outils de modélisation (matières, bois, formes tournées, lampes par groupe, cachettes) et `tapis.py` dessine les tapis et les parquets.

Pour ajouter une cachette ou une pièce : la modeler dans `piece.py` sous `with cachette('nom','Le nom',(x,y,z))`, refaire les trois étapes, puis décrire la pièce dans `PIECES` de `../commun.js`.

## Les bancs d'essai

Ils pilotent de vrais navigateurs (Playwright, Chromium sans écran). Il faut le site servi sur le port 8800 (`python3 -m http.server 8800` à la racine du dépôt) et un relais MQTT local sur le port 8899 (`node cachee/outils/broker.mjs`).

- `banc.mjs` : une partie entière, avec des écrans et des téléphones joués par des robots. `ECRANS=3 TELS=5 VITE=3 node banc.mjs`. `SOL=1` met le dernier écran au sol, `TAILLE=1920x1080` règle sa fenêtre, `CAP=dossier` garde une capture de chaque moment, `ADRESSE=.8` règle l'adresse des robots.
- `liens.mjs` : qui mène la partie, comment un écran en rejoint un autre (même navigateur, code tapé, QR code scanné par un téléphone), ce qui se passe quand l'écran qui mène s'en va.
- `tsoiree.mjs` : avec « Les écrans de la soirée » (`ensemble/`), le jeu lancé sur la télé s'ouvre seul sur les autres écrans et les rend à leurs applis à la fin.

`?vite=4` sur l'adresse du jeu accélère la partie (les bancs s'en servent) ; `?relais=ws://…` impose un relais d'essai.
