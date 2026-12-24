# Outils des Oscars de la soirée

Fabrication (Python 3 avec `bpy`, `numpy`, `pillow`, `OpenEXR`, `scipy`, `mido` ; `fluidsynth`, `fluid-soundfont-gm` et `ffmpeg` pour la musique ; Node pour les pictogrammes) :

- `scene.py` : la statuette, le rideau, la scène, en 3D (`kit.py` est la boîte à outils de modelage, la même que celle du grand plateau télé). `ECH=1 SPP=200 python3 scene.py rendus/` écrit une image par groupe de lumières (`amb`, `rideau`, `cle`, `gauche`, `droite`, `contre`, `guirl`) et `scene.json` (où est la statuette dans l'image) : une vingtaine de minutes sur quatre cœurs. `SEULE=1 ECH=1 SPP=160 python3 scene.py rendus/` écrit la statuette seule, détourée (`statuette.png`, pour le téléphone et l'icône).
- `melange.py images rendus/ ../img` : convertit les lumières en webp et écrit `img/scene.js`. `melange.py apercu rendus/ essai.jpg [soiree|suspense|triomphe]` montre un mélange ; c'est aussi lui qui donne `img/scene.jpg`, l'image de secours sans WebGL.
- `musique.py ../son [noms…]` : compose et rend les douze sons de la cérémonie (un quart de minute). Il emprunte ses briques à `plateau/outils/musique.py`.
- `icones.mjs dossier` : écrit `icones.js` à partir du paquet npm `@iconify-json/game-icons` installé dans `dossier`. Les pictogrammes voulus sont ceux de `categories.js`, plus la liste en tête du script.

Essais (Node avec Playwright, site servi sur le port 8800, relais MQTT local en websocket sur le port 8899) :

- `regles.mjs` : 79 contrôles des règles, avec l'horloge avancée à la main (ouverture des catégories, votes, propositions, égalités, cérémonie, flèches, lendemain). `node regles.mjs`, sans navigateur.
- `soiree.mjs` : une soirée entière avec de vraies pages, l'écran, un écran qui recopie et six téléphones : votes, changement d'avis, invité sans téléphone, catégorie proposée, appel, cérémonie avec une égalité tranchée par la salle, bravos, palmarès, nouvelle édition (25 contrôles). `CAP=dossier` garde une capture de chaque moment.
- `cap.mjs` : captures de l'écran dans plusieurs formats, avec une soirée fabriquée d'un coup (`F=tab,pc,tel,debout,carre,cadre`, `S=affiche,sommaire,appel,nommes,enveloppe,gagnant,discours,final,palmares,reglages`, `CAP`, `ECH`). `cadre` ouvre l'écran dans `cadre.html`, comme dans la page `ensemble/`.

`window.__ecran` (écran) et `window.__manette` (téléphone) servent aux bancs : `__ecran.M` est le moteur des règles, `__ecran.ordre('appel'|'lance'|'suite'|'retour')` commande la cérémonie, `__ecran.passe()` change d'affiche.
