# Outils de « Meurtre au manoir »

Les images du jeu sont calculées avec Blender utilisé comme module Python (`pip install bpy pillow`, rendu Cycles sur processeur).

- `kit.py` : petites fonctions de modélisation (boîtes, solides de révolution, tubes, matières).
- `tapis.py` : dessine les tapis d'Orient ; à lancer une fois avant `manoir.py`.
- `manoir.py a 2880 64` : le manoir éclairé ; `manoir.py b 2880 64` : le même, lumières éteintes.
- `pers.py <suspect> 600 64` : un portrait ; `preuve.py <objet> 560 48` : une pièce à conviction.
- `conv.py` : convertit le tout en WebP dans `manoir/img/`.
- `tma.mjs` : banc d'essai, une partie complète avec NT téléphones simulés (broker MQTT local sur 8899, site servi sur 8800).

Les chemins sont ceux de la machine qui a servi (`/home/user/manoir3d`) : à adapter.
