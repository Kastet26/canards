# Outils du mur de photos

Fabrication (Python avec `pillow`, à lancer depuis `outils/`) :

- `icones.py` : les icônes de l'application (un polaroïd pendu à sa guirlande).

Essais (Node avec Playwright, site servi sur le port 8800, relais MQTT local en websocket sur le port 8899 ; `tapplis.mjs` veut aussi deux autres relais, 8898 et 8897). Les photos d'essai sont fabriquées par le banc lui-même.

- `tphotos.mjs` : de vraies pages, écrans et téléphones, et un espion abonné à tout le relais.
  - `PARTIE=envoi` : clé dans l'ancre du QR code seulement, liaison directe puis envoi par le relais seul (`?direct=0`), position GPS effacée, rien de lisible pour l'espion, téléphone sans clé ou avec une fausse clé, cœurs, retraits, plusieurs photos d'un coup, téléphone rechargé, mur fermé puis rouvert (la photo attend sur le téléphone).
  - `PARTIE=album` : ajout depuis l'écran, retrait par l'hôte, fichier zip relu, réglage « les invités voient le mur », nouvel album et ancien gardé, QR code agrandi.
  - `PARTIE=ecrans` : second écran qui recopie, retrait et ajout depuis lui, relève quand le premier se ferme, retour du premier, mur dans un cadre (page qui réunit les applis).
  - `CAPTURES=dossier` garde des images des étapes.
- `tmise.mjs` : le mur sur six formats d'écran, vide puis avec quatorze photos (`P=dossier de photos .jpg`, `S=dossier des captures`) ; rien ne sort de l'écran ni ne passe sous la carte du QR code.
- `tapplis.mjs` : le socle commun des applis de soirée (`lib/applis.js`) : onglets, clé, téléphone qui reste dans son appli, jeu qui l'emmène, retour.

Jamais essayé avec de vrais téléphones, ni sur les vrais relais publics, ni sur un vrai Wi-Fi (la liaison directe passe ici entre deux pages du même ordinateur).
