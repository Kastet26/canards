# L'image cachée : outils et bancs

Rien de ce dossier n'est chargé par le jeu. Il sert à fabriquer les photos et les sons, et à vérifier que tout marche.

## Les bancs

Il faut le site servi sur le port 8800 et un relais MQTT local sur le port 8899 :

```
python3 -m http.server 8800            # à la racine du dépôt
npm i aedes aedes-server-factory ws mqtt playwright
node broker.mjs                        # trois lignes : aedes + aedes-server-factory, WebSocket sur 8899
```

- `node verif.mjs` : les données. Chaque photo a son fichier, une réponse unique rangée dans une famille, un cadre valable, et cinq fausses réponses sans piège (jamais un mot trop proche de la bonne réponse, jamais un mot général avec son cas particulier). `--tout` écrit un tirage par photo, à relire.
- `node regles.mjs` : 79 contrôles des règles. L'écran est en pause, l'horloge de la page est tenue par le banc, des joueurs factices parlent directement à l'écran : cagnotte, buzzer le plus tôt même arrivé en second, main de 9 secondes, erreur, hors-jeu, paris, moitié-moitié, finale, retardataire, flèches, fin de partie. `LONG=1` écrit chaque contrôle.
- `node tel.mjs` : une partie entière avec de vraies pages téléphone, jouées par des robots qui touchent les vrais boutons. `NT` téléphones (4), `D` partie 0 à 2, `M` manche de départ, `PB` part de bonnes réponses, `ECRAN=mur|sol`, `CAP=dossier` pour des captures, `REJOUE=1` pour relancer depuis un téléphone, `MAX` secondes.
- `node cap.mjs dossier` : une capture de chaque moment du jeu, toujours la même (horloge tenue par le banc). `ECRAN=sol`, `NJ=12` pour douze joueurs.

Les pages exposent `window.__ecran` et `window.__manette` pour les bancs. Avec `?relais=ws://127.0.0.1:8899`, le jeu n'utilise que ce relais.

## Les photos

Dossier `photos/`. Les photos viennent de Flickr par le jeu de données Open Images (parties « validation » et « test »), qui donne pour chaque image son auteur, sa licence et, souvent, le cadre du sujet. Toutes sont sous licence CC BY 2.0.

1. `candidats.py` : lit les tables d'Open Images (`$OI/meta/`) et garde, pour chaque sujet voulu, les photos où il est seul, grand et entier.
2. `planches.py`, `planches2.py` : assemblent les photos brutes déjà téléchargées (`$OI/brut/`) en planches à regarder et notent le recadrage 3:2 de chacune (`cadres.json`).
3. `choix.py` : le choix fait à l'œil, une ligne par photo retenue : clé sur la planche, réponse en français, rayon, niveau de 1 à 3.
4. `revue.py` : planches de relecture en grand des photos retenues.
5. `export.py` : écrit `cachee/photos/*.webp` (rotation EXIF, conversion sRGB, recadrage, 960 × 640, WebP), `cachee/photos.js` et `cachee/photos/AUTEURS.md`. Les photos écartées à la relecture y sont listées avec la raison (`RETIRE`).

Pour ajouter une photo à la main : une image 960 × 640 en WebP dans `cachee/photos/`, une ligne dans `photos.js` (fichier, réponse, rayon, niveau, cadre du sujet en fractions de l'image, auteur), sa réponse dans une famille de `leurres.js`, une ligne dans `photos/AUTEURS.md`, puis `node verif.mjs`. La photo doit avoir une licence qui permet de la publier (voir `CREDITS.md`).

## Les sons

`musique.py dossier [noms…]` compose et rend la musique : partitions MIDI écrites en Python, jouées par FluidSynth avec la banque FluidR3 GM (`apt install fluidsynth fluid-soundfont-gm`, `pip install mido scipy numpy`), puis MP3 par ffmpeg. Seize sons courts et cinq boucles (`b_*.mp3`) ; une boucle est rendue trois fois de suite et l'on garde le tour du milieu, avec un fondu de 40 ms à la couture. Si le tempo d'une boucle change, reporter sa durée dans `TOURS`, en tête de `sons.js`.
