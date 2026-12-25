# Ni oui ni non : outils

Rien ici n'est chargé par le jeu : ce sont les scripts qui ont fabriqué son image, et le banc de test.

## Le bureau d'interrogatoire (Blender en module Python)

    pip install bpy pillow numpy OpenEXR
    apt-get install libegl1 libgl1 libgles2 libegl-mesa0 libgl1-mesa-dri
    SPP=220 ECH=1 python3 bureau.py dossier_de_rendu      # environ 14 minutes sur 4 cœurs
    python3 mixe.py images dossier_de_rendu ../img        # nuit.webp, lampe.webp, alerte.webp, bobines, bureau.js
    python3 mixe.py apercu dossier_de_rendu essai.jpg 1 0 # un aperçu : lampe de 0 à 1, alerte de 0 à 1

`bureau.py` calcule le bureau vu de dessus, une image par groupe de lumières : la pièce la nuit (le jour des stores),
la lampe de bureau, le gyrophare du buzz. L'écran les additionne : la lampe claque quand on appelle le suivant,
le rouge bat au buzz. Les deux bobines du magnétophone sont calculées à part, sur fond transparent, pour tourner.
`bureau.js` donne, en mètres, la place de la feuille, de la fiche, de la planchette, du cadran, du compteur, du voyant
et du chronomètre, où l'écran dessine. `kit.py` est la boîte à outils Blender du Grand plateau télé (`plateau/outils/`).

## Le banc : une partie entière avec de vraies pages téléphone

Il faut le site servi sur le port 8800 (`python3 -m http.server 8800` à la racine du dépôt) et un relais MQTT
local sur le port 8899 (aedes, voir `sources/salon/bancs/broker.mjs` dans les fichiers du projet).

    NT=4 node tel.mjs

Des robots tiennent les téléphones : ils entrent, lancent, touchent « Je suis prêt », répondent aux questions,
buzzent, votent, réécoutent la bande. Le micro est remplacé par une fausse voix : une note sur un fond de souffle,
différente à chaque question. Le banc vérifie qu'aucune page ne lève d'erreur, que la partie va jusqu'au verdict
final, que la question suivante tombe bien quand le robot a répondu (aucun « trop lent »), et que la bande réécoutée
après un buzz est le bon morceau : la bonne note, au bon instant (l'écart avec ce que le robot a vraiment fait
est affiché en millisecondes ; 20 ms environ sur ce banc).

Réglages (variables d'environnement) : `NT` téléphones (1 à 12), `REG='{"niveau":2,"tours":1,"longueur":0}'`,
`BUZZ` chance de buzzer par question, `MUET=n` le téléphone n ne répond jamais (tout doit être « trop lent »),
`SANS_MICRO=n` ou `tous` le micro est refusé, `SANS_DIRECT=1` pas de liaison directe (la bande passe chiffrée par le relais),
`VRAI_MICRO=1` le faux micro de Chromium (des bips) à la place de la fausse voix, pour passer par le vrai chemin du micro,
`PERTE=1` le relais perd un morceau de chaque bande au premier envoi (à lancer avec `SANS_DIRECT=1` : la bande doit arriver au renvoi),
`DIRECT_MORT=1` liaison directe ouverte qui ne porte pas la bande (elle doit repartir par le relais), `DIRECT_MORT=2` qui ne porte plus rien
(le téléphone doit la couper et tout repasser par le relais), `FAIBLE=0.05` micro vingt fois moins sensible,
`DORT=1` le micro de l'invité s'endort en cours de passage (il doit repartir tout seul), `DORT=2` il faut le rouvrir à neuf, `DORT=3` un juré buzze pendant ce sommeil (l'écran doit passer au vote sans attendre la bande),
`SITE=http://127.0.0.1:8801` pour essayer une autre version du site,
`PASSE=n` le téléphone n passe son tour, `AVOUE=n` le téléphone n avoue à la question 3, `DEPART=1` l'invité sur le gril s'en va,
`ARRIVE=1` un retardataire, `ECRAN=sol`, `VW` et `VH` taille de l'écran, `CAP=dossier` captures de l'écran et des téléphones,
`MAX` durée limite en secondes.

## Ce que le banc ne dit pas

Le micro d'un vrai téléphone (autorisation, niveau, bruit de la pièce), le rendu des voix dans les enceintes et le
réglage de « il parle » avec une vraie voix : les seuils sont en tête de `manette.js` (`VOIX`), les durées en tête de `ecran.js`.
