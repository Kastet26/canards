# Outils du grand plateau télé

Fabrication (Python 3.11 avec `bpy`, `numpy`, `pillow`, `OpenEXR`, `scipy`, `mido` ; `fluidsynth`, `fluid-soundfont-gm` et `ffmpeg` pour la musique) :

- `studio.py` : le studio en 3D. `PLAN=face|large|finale SPP=130 ECH=1 python studio.py rendus/` écrit une image par groupe de lumières et la géométrie du plan (une quinzaine de minutes par plan sur quatre cœurs).
- `masque.py` et `logo.py` : la silhouette du métal devant les cuves, et le titre en relief.
- `melange.py images rendus/ PLAN ../img` : convertit les lumières en webp. `melange.py apercu rendus/ PLAN essai.jpg` montre le mélange.
- `finition.py rendus/ ../img` : écrit `scene.js`, le masque et le logo resserré. À lancer en dernier.
- `musique.py ../son [noms…]` : compose et rend les musiques et les bruitages (une demi-minute).

Essais (Node avec Playwright, site servi sur le port 8800, relais MQTT local en websocket sur le port 8899) :

- `regles.mjs` : 65 contrôles des règles, avec l'horloge avancée à la main (jokers, buzzer, mises, finale, arrivées et départs, flèches).
- `tel.mjs` : une émission entière avec de vraies pages téléphone et des robots (`NT`, `D`, `M`, `PB`, `ECRAN`, `CAP`, `PHOTO`).
- `cap.mjs` : captures de chaque étape (`S=qcm,buzz:3/m,classement…`, `N`, `VW`, `VH`, `ECRAN`).
