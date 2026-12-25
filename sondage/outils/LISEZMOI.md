# Le sondage en or massif : les outils

Rien de ce dossier n'est chargé par le jeu. Il sert à refaire le décor, la musique, et à rejouer des parties d'essai.

## Le plateau (Blender)

Le décor est une image calculée d'avance, avec une image par groupe de lumières (ambiance, rideau, dorures, tableau, totem rouge,
totem bleu, sol). `decor.js` les additionne en direct, chacune avec sa couleur et sa force : c'est ce qui permet de plonger le plateau
dans le noir pendant le suspense ou de l'embraser quand un lingot se retourne.

    pip install bpy pillow numpy          # Blender en module Python (Python 3.11)
    SPP=120 python decor.py /tmp/rendus   # le décor en ligne ; une douzaine de minutes sur 4 cœurs (ECH=.3 SPP=20 pour un essai)
    python melange.py apercu /tmp/rendus apercu.jpg      # toutes lumières allumées, pour vérifier
    python melange.py images /tmp/rendus ../img          # écrit img/decor-*.webp et img/scene.js

`img/scene.js` porte les mesures du décor (caméra, alcôve du tableau, totems) : `decor.js` s'en sert pour poser les lingots en 3D
exactement dans l'image. Si on déplace quelque chose dans `decor.py`, il suffit de relancer les deux commandes.
`kit.py` est la petite boîte à outils Blender partagée avec le Grand plateau télé.

## La musique et les bruitages

    apt install fluidsynth fluid-soundfont-gm ffmpeg
    python musique.py ../son

Tout est écrit en notes dans `musique.py` (générique, jingles, quatre boucles de fond) et joué par FluidSynth. Chaque boucle commence
et finit par un petit bout de la musique voisine (`MARGE`), ce qui permet à `sons.js` de la refermer sans trou : si on change un tempo
ou une longueur, reporter la durée du tour dans `TOURS`, en tête de `sons.js`.

## Les essais

    node moteur.test.mjs                  # le moteur du sondage et le contrôle des questions (doublons, synonymes en conflit, longueurs)

`tel.mjs` joue une partie entière avec de vraies pages de téléphone, pilotées par des robots qui touchent les vrais boutons.
Il faut le site sur le port 8800 (`python3 -m http.server 8800` à la racine du dépôt) et un relais MQTT local sur le port 8899
(aedes : `npm i aedes aedes-server-factory`, puis trois lignes : `createBroker`, `createServer(aedes,{ws:true})`, `listen(8899)`).

    NT=6 VITE=1 DUREE=0 RYTHME=0 node tel.mjs             # six téléphones, partie courte, étapes sans geste écourtées
    NT=1 VITE=1 node tel.mjs                              # un seul invité : la régie joue l'autre équipe
    NT=12 ECRAN=sol VW=1024 VH=768 REJOUE=1 CAP=/tmp/cap node tel.mjs   # douze, image au sol, captures de chaque étape
    NT=8 ARRIVE=1 DEPART=1 LENT=3 MUET=5 MAX=700 node tel.mjs           # retardataire, départ, un qui ne valide jamais, un qui ne propose jamais

Il sort en erreur si une page plante, si un téléphone ne montre pas la bonne page, si deux téléphones ont la main en même temps,
si les scores des téléphones et de l'écran diffèrent, si les lingots gagnés ne correspondent pas aux lingots retournés, si un son
ne se charge pas, ou si la partie ne va pas au bout.

## Écrire des questions

Tout est dans `questions.js`, avec le mode d'emploi en tête du fichier. Après toute retouche : `node moteur.test.mjs`.
