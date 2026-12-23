# Outils de « La disparue du lac »

Rien de ce dossier n'est chargé par le jeu : ce sont les scripts qui ont fabriqué ses images et ses cassettes, et le banc de test.

## Images (Blender)

`pip install bpy pillow numpy` installe Blender comme module Python. Les scripts réutilisent `manoir/outils/kit.py`.
Dossier de travail : `~/lac3d` (ou la variable `LAC3D`), avec `polices/` (les .ttf d'origine : alfa, anton, caveat500, caveat700, elite,
marker, oswald500, oswald700, pacifico, vt323), `tex/` et `out/`.

- `tex.py` : textures dessinées (affiche de la fête, panneau du ponton, étiquettes des fûts…).
- `lac.py nuit|vide <largeur> <échantillons>` : le lac vu du ciel, la nuit du 15 août 1996 ou vidé en 2026.
- `photos.py <scène> [variante] [largeur] [échantillons]` : les photos du dossier (affiche, ponton, futs 0 à 3, barque, salle, bidon,
  objet yann|mado|gerard|bruno, solene).
- `tirage.py` : grain, couleurs et date orange d'un tirage des années 1990, feu d'artifice de l'image du jeu, puis WebP dans `lac/img/`
  et aperçu `apercus/lac.jpg`.
- `lot.sh` : tout refaire d'un coup (environ 25 minutes sur 4 cœurs).

Repère du lac : x de -14 à 14, y de -9,93 à 8,73 (image 3:2). Les lieux de `affaire.js` (`LIEUX`) sont dans ce repère.

## Cassettes

`pip install piper-tts numpy scipy`, plus `ffmpeg` avec rubberband. Voix Piper `fr_FR-siwis-medium` et `fr_FR-upmc-medium`
(téléchargées depuis les publications `tts-models` de k2-fsa/sherpa-onnx), rangées dans un dossier.

    python3 cassettes.py <dossier des voix> ../son [noms…]

Chaque cassette est décrite dans le script (qui parle, silences, bruits). Si un texte change ici, changer aussi la transcription
dans `affaire.js` (`texte` de la pièce, `APPEL` et `APPEL_T` pour l'appel de la fin).

## Banc de test

`tlac.mjs` joue une enquête entière en accéléré : un écran et de vraies pages de téléphone pilotées par Playwright.
Il faut le site sur le port 8800 (`python3 -m http.server 8800` à la racine du dépôt) et un relais MQTT local sur le port 8899
(par exemple aedes avec websocket-stream).

    NT=6 ECRAN=mur VW=1920 VH=1080 node tlac.mjs

Variables : `NT` (1 à 12 téléphones), `ECRAN` (sol ou mur), `VW`, `VH`, `X` (0 à 3 : qui Solène fuyait), `FAUX=1` (l'équipe se trompe
d'abord, deux joueurs sur six accusent à tort), `MUET=1` (personne ne répond : indices puis temps écoulé), `NOREP=1` (personne ne décroche
à la fin), `VOIX=0` (cassettes en texte seulement), `SH` (dossier des captures), `PX` (préfixe des captures).
