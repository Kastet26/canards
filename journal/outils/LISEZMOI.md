# Le journal télévisé fou : outils

Rien ici n'est chargé par le jeu : ce sont les scripts qui ont fabriqué ses images et ses sons, et le banc de test.

## Le plateau (Blender en module Python)

    pip install bpy pillow numpy
    apt-get install libegl1 libgl1 libgles2 libegl-mesa0 libgl1-mesa-dri
    SPP=200 ECH=1 python3 plateau.py dossier_de_rendu     # environ 8 minutes sur 4 cœurs
    python3 melange.py images dossier_de_rendu ../img     # fond.webp, mur.webp, alerte.webp, plateau.js

`plateau.py` calcule une image par groupe de lumières (ambiance, lumière du mur d'images, alerte rouge).
L'écran les additionne : le mur prend la couleur de la rubrique, l'alerte s'allume au fou rire.
`plateau.js` donne la place du mur d'images et du bandeau du bureau, où l'écran dessine.
`kit.py` est la boîte à outils Blender du Grand plateau télé (`plateau/outils/`).

## Les décors des grandes rubriques et les cartes de la météo

    SPP=140 python3 decors.py rue ../img/rue.webp      # rue, stade, debat, cabinet : une à six minutes chacun
    python3 cartes.py ../img                           # carte0.webp… et cartes.js, onze secondes (numpy, scipy, pillow)

Pour un nouveau pays : un contour et quatre régions à ajouter dans `F`, en haut de `cartes.py`. Les noms des régions se lisent
dans les bulletins (« Dans le massif du Talon, … »).

## La musique

    apt-get update && apt-get install fluidsynth fluid-soundfont-gm ffmpeg
    pip install mido scipy numpy
    python3 musique.py ../son

Générique, jingles des rubriques (sport, météo, débat, rue, expert), virgule entre deux sujets, fou rire, fin de journal, podium, applaudissements, et deux boucles
(tapis du direct, vote). Les boucles sont jouées trois fois et l'on garde le tour du milieu, pour une couture sans clic.

## Le banc : une soirée entière avec de vraies pages téléphone

Il faut le site servi sur le port 8800 (`python3 -m http.server 8800` à la racine du dépôt) et un relais MQTT
local sur le port 8899 (aedes, voir `sources/salon/bancs/broker.mjs` dans les fichiers du projet).

    NT=4 node tel.mjs

Des robots tiennent les téléphones : ils entrent, lancent, changent des mots (puces et mots tapés) pendant la
pause de rédaction, touchent « J'ai fini », jouent leur carte de régie, lisent le prompteur, signalent des rires, votent. Le banc vérifie qu'aucune page ne lève d'erreur,
que la soirée va jusqu'au podium, que chaque phrase du prompteur est mot pour mot celle que l'écran a figée,
qu'aucun texte ne garde de trace de fabrication et que personne ne peut écrire pendant le direct.

Réglages (variables d'environnement) : `NT` téléphones (1 à 12), `REG='{"journaux":3,"court":1,"tele":1}'`,
`LIRE` secondes par phrase, `RIRE` chance de rire, `PASSE=n` le présentateur n passe son tour, `LENT=n` le téléphone n ne touche jamais « J'ai fini », `REPR=1` le présentateur reprend l'antenne aux invités, `RUB=micro|match|debat|expert` impose la grande rubrique (avec `CAP`, elle est photographiée sur tous les téléphones en scène), `IMPRO=0` les robots improvisent jusqu'au bout du chrono, `ARRIVE=1` un retardataire,
`DEPART=1` un farceur s'en va (`2` : le reporter, en plein duplex ; `3` : l'invité de la grande rubrique, en pleine scène), `ECRAN=sol`, `VW` et `VH` taille de l'écran, `CAP=dossier` captures,
`PHOTO` délai en millisecondes avant la capture d'une phrase, `MAX` durée maximale en secondes.

Après toute retouche du jeu, rejouer au moins : `NT=1`, `NT=2`, `NT=4 REG='{"duplex":0}'`, `NT=4 REG='{"rub":0}'` et `NT=6`. Une panne du 27/12 (le jeu ne démarrait plus sans duplex)
est passée parce que seuls les cas de la nouveauté avaient été rejoués. Penser aussi à changer le `?v=…` des scripts dans `index.html` et `m.html`.

`window.__ecran` et `window.__manette` (fin de `ecran.js` et de `manette.js`) servent aux robots.
