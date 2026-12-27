# Outils du juke-box

Fabrication (Python avec `numpy` et `pillow`, à lancer depuis `outils/`) :

- `disque.py` : la lumière et les sillons du vinyle (transparent, posé sur la couleur de l’invité) : `python disque.py ../img/disque.webp essai.jpg`.
- `icones.py` : les icônes de l'application, à partir du disque.

Essais (Node avec Playwright, site servi sur le port 8800, relais MQTT local en websocket sur le port 8899). Aucun compte Spotify : `faux-spotify.mjs` répond à la place de l'API.

- `tjb.mjs` : de vraies pages téléphone et le faux Spotify. `PARTIE=liste` (accord, ajouts, ordre, cœurs, votes, retouches de l'hôte, page rechargée), `PARTIE=enchaine` (fin des chansons ; `FIGE=1` : lecteur qui ignore les changements d'ordre), `PARTIE=soucis` (Spotify fermé, playlist refusée ou effacée, quota).
- `tecrans.mjs` : `PARTIE=ecrans` (télé qui recopie, second écran, changement de commandes), `PARTIE=jeu` (pause pendant un jeu, reprise, blind test), `PARTIE=son` (choix de l'enceinte, « Cet écran », volume).
- `tsuite.mjs` : l'hôte écoute sa propre playlist. `PARTIE=apres` (chanson suivante annoncée, changement, pause, blind test, boucle), `PARTIE=enchaine` (un invité passe après la chanson en cours, bout de la playlist, juke-box en retrait), `PARTIE=zap` (vote de cinq téléphones).
- `trecherche.mjs` : la recherche. `PARTIE=tel` (frappe, rubriques, pages artiste et album, retour, « + », cœur, liens collés, Spotify qui ralentit), `PARTIE=mur` (la même sur l'écran, avec le prénom), `PARTIE=foule` (huit invités à la fois).
- `tmise.mjs` : titres courts et très longs sur neuf formats d'écran, rien ne déborde ni ne se chevauche ; vérifie aussi que l'application est installable.
- `cap.mjs` : captures (`S=vide,depart,joue,commandes,ajout,pause,jeu,fiche,coeurs,epuise`, `F=tab,pc,tel,carre,debout`, `ECH` échelle, `X` suffixe).
