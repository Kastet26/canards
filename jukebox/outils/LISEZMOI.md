# Outils du juke-box

Fabrication (Python avec `bpy`, `numpy`, `pillow`, `OpenEXR`) :

- `juke.py` : le juke-box en 3D. `FORME=16x9|4x3 SPP=48 python juke.py rendus/` écrit une image par groupe de lumières et la place des cartes (une dizaine de minutes par forme sur quatre cœurs).
- `melange.py images rendus/ ../img` : convertit les lumières en webp et écrit `place.js`. `melange.py essai …` montre le mélange.

Essais (Node avec Playwright, site servi sur le port 8800, relais MQTT local en websocket sur le port 8899). Aucun compte Spotify : `faux-spotify.mjs` répond à la place de l'API.

- `tjb.mjs` : de vraies pages téléphone et le faux Spotify. `PARTIE=liste` (accord, ajouts, ordre, cœurs, votes, retouches de l'hôte, page rechargée), `PARTIE=enchaine` (fin des chansons ; `FIGE=1` : lecteur qui ignore les changements d'ordre), `PARTIE=soucis` (Spotify fermé, playlist refusée ou effacée, quota).
- `cap.mjs` : captures (`S=vide,depart,joue,ajout,pause,epuise`, `VW`, `VH`, `ECRAN=mur|sol`, `X` suffixe).
