# Outils de « La scène de crime »

## Les images

La pièce et les six portraits sont calculés avec Blender utilisé comme module Python (`pip install bpy pillow opencv-python-headless`, rendu Cycles sur processeur). `kit.py` et `tapis.py` sont ceux de `manoir/outils/`.

- `piece.py 3072 40` : le bureau d'Hector Magot vu de dessus (7,5 m sur 5 m, l'image en couvre 8,6), en une dizaine de minutes sur quatre cœurs. `base.py` porte les meubles communs, `corps.py` refait le contour à la craie (`corps.json`).
- `suspects.py <bruno|clarisse|igor|jade|octave|solange> 640 64` : un portrait devant la toise (`pers_base.py` : les bustes de mannequins de « Meurtre au manoir »).
- `conv.py` : convertit le tout en WebP dans `crime/img/`.

Si un meuble bouge dans `piece.py`, les lieux des pistes (`LIEUX`, `LEURRES`, `CHEMINS` dans `commun.js`) doivent suivre : `S=lieux node cap.mjs` les dessine sur l'image.

## Les bancs d'essai

Il faut le site servi sur 8800 (`python3 -m http.server 8800` à la racine du dépôt) et un relais MQTT local sur 8899 (aedes en WebSocket).

- `node tirage.cjs 20000` : tire des affaires et vérifie qu'un seul suspect colle à tous les faits, que deux faits ne suffisent jamais, et que les pistes ne se gênent pas.
- `cap.mjs` : captures de l'écran, état par état, avec de faux enquêteurs (`S=attente|brief|fouille|vote|accuse|recon|coupable|bilan|lieux`, `N`, `ECRAN=mur|sol`, `VW`, `VH`, `OK=0`).
- `logique.mjs` : les règles sans téléphone (répartition de 1 à 12, arrivées, départs, refus, coups de pouce, vote, enchaînement).
- `tel.mjs` : une enquête entière avec de vraies pages de téléphone et des robots qui font les vrais gestes (`NT`, `CAS`, `PERD`, `ARRIVE`, `DEPART`, `DIRECT=0`, `ECRAN`).
- `geste.mjs` : le doigt sur la vue (glisser dans les quatre sens de « Tourner ma vue », mini-carte).
