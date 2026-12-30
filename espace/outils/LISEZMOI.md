# Atelier de la hotte qui n'existe plus

## Les décors (Blender)

`kit.py` est l'atelier commun : maillages numpy, matières, rendu Cycles par éclairage séparé. `lave.py`, `foret.py` et `mer.py` sont les trois mondes.
L'horloge et l'espace n'ont pas d'image : ils sont calculés en direct par la page.

    pip install bpy==5.3.1 pillow numpy opencv-python-headless      # Python 3.13
    mkdir -p hd && FILS=4 python foret.py 2144 32 hd # largeur (2144 : un point de décor par point d'image), échantillons, dossier : un quart d'heure sur 4 cœurs
    python range.py foret hd/foret.npz ../img        # WebP, profondeur et gains.json

Chaque monde donne trois images (`_a`, `_b`, `_c`, trois éclairages que la page dose en direct), la profondeur (`_d.zz`, 12 bits, même taille, chaque point écrit par sa différence avec ses voisins puis compressé) et, pour la lave, un masque (`_m`).
Le cadre va de -0,42 à 0,42 en largeur et de -0,20 à 0,42 en hauteur (direction du regard divisée par la profondeur) : la page lit l'image avec la direction du regard, sans calage.

## Le banc

    python3 -m http.server 8800        # à la racine du site
    # un relais MQTT local sur ws://127.0.0.1:8899 (npm i aedes ws)
    node espace/outils/tespace.mjs     # ou vie, cale, tel, image ; CAP=dossier garde des images

## La caméra du projecteur

Les nombres de `Q`, en haut de `monde.js`, viennent d'une photo prise depuis le projecteur : les joints du carrelage (carreaux de 10 cm) ont donné la position et l'orientation de l'appareil.
Le calage de la page ne touche pas à ces nombres : il ajoute une homographie, et replace chaque arête sur son rayon.
