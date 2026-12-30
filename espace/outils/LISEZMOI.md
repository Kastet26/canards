# Atelier de la hotte qui n'existe plus

## Les décors (Blender)

`kit.py` est l'atelier commun : maillages numpy, matières, rendu Cycles par éclairage séparé. `lave.py`, `foret.py` et `mer.py` sont les trois mondes.
L'horloge n'a pas d'image : elle est calculée en direct par la page. L'espace a son propre atelier, `ciel/` (plus bas).

    pip install bpy==5.3.1 pillow numpy      # Python 3.13
    mkdir -p hd && FILS=4 python foret.py 1536 32 hd # largeur, échantillons, dossier : une douzaine de minutes sur 3 cœurs
    python range.py foret hd/foret.npz ../img        # WebP, profondeur et gains.json

Chaque monde donne trois images (`_a`, `_b`, `_c`, trois éclairages que la page dose en direct), la profondeur (`_d.bin`, 16 bits, demi-taille) et, pour la lave, un masque (`_m`).
Le cadre va de -0,42 à 0,42 en largeur et de -0,20 à 0,42 en hauteur (direction du regard divisée par la profondeur) : la page lit l'image avec la direction du regard, sans calage.

## L'espace (`ciel/`)

De vraies images, préparées une fois pour toutes. Rien n'est téléchargé pendant la soirée, tout est dans `../img/`.

    pip install numpy scipy opencv-python-headless pillow astropy h5py numba
    cd ciel && mkdir -p out avant
    python prend.py cliffs && python sans.py cliffs && python ciel_fin.py cliffs   # puis pil, tar, ori
    mv out/ciel_*_r.webp avant/ && python relief.py
    python lune.py ; python geante.py && python geante2.py
    python terre.py && python terre2.py                                        # goes.nc : voir terre.py

- `prend.py` prend les mosaïques du télescope James Webb (six filtres par région) sur le dépôt public de la NASA et les aligne ; `sans.py` sépare les étoiles du gaz ; `ciel_fin.py` donne le gaz en couleurs (`ciel_*.webp`), le relief (`ciel_*_r.webp`, blanc = proche) et les 2 400 étoiles les plus vives (`ciel_*.bin`, neuf octets chacune : place, éclat, couleur). `relief.py` adoucit le relief : au-delà d'une certaine pente, le décalage du regard plierait l'image.
- `geante.py` calcule l'écoulement d'une planète gazeuse (tourbillons et courants en bandes) et `geante2.py` y pose la grande tache ; la page fait ensuite avancer les nuages avec la carte des vitesses (`geante_v.png`) et les colore selon la planète.
- `lune.py` creuse des cratères ; `terre.py` et `terre2.py` remettent à plat un morceau de l'image du satellite GOES-19.

## Le banc

    python3 -m http.server 8800        # à la racine du site
    # un relais MQTT local sur ws://127.0.0.1:8899 (npm i aedes ws)
    node espace/outils/tespace.mjs     # ou vie, cale, tel, image ; CAP=dossier garde des images

## La caméra du projecteur

Les nombres de `Q`, en haut de `monde.js`, viennent d'une photo prise depuis le projecteur : les joints du carrelage (carreaux de 10 cm) ont donné la position et l'orientation de l'appareil.
Le calage de la page ne touche pas à ces nombres : il ajoute une homographie, et replace chaque arête sur son rayon.
