# Bancs des missions secrètes

Le site servi sur 8800 depuis la racine du dépôt (`python3 -m http.server 8800`) et un relais MQTT local en websocket sur 8899 (aedes, voir `sources/salon/bancs/broker.mjs` dans les fichiers du projet).

- `node tmoteur.mjs` : les règles seules, sans navigateur. Horloge et hasard simulés, une soirée de quatre heures (`N=12` pour douze agents).
- `PARTIE=soiree node tmi.mjs` : le mur et de vraies pages de téléphone. Mission, piège, démasqué, joker, contact, téléphone fermé puis rouvert, mur fermé puis rouvert, téléphone sans la clé.
- `PARTIE=grand node tmi.mjs` : écran qui recopie, seconde fenêtre, opération générale, vote, dévoilement, nouvelle soirée.
- `node tmaison.mjs` : « La maison réagit », avec quatre écrans de la soirée et de fausses lampes (`python lumieres/outils/salle.py --relie`, une salle neuve à chaque passage de préférence). Une minute et demie. `CAP=dossier` pour les images.
- `F=s23,petit,iphone,couche node captel.mjs` : captures du téléphone dans chaque état ; signale ce qui déborde. `BAS=1` ajoute la place de la barre des applis.
- `S=ok,signal F=tab,pc node cap.mjs` : captures du mur dans chaque état (`S`) et chaque format (`F`).
- `node icones.mjs` : refait les icônes. `python3 textures.py` : refait le kraft et le papier.

Dans la console du mur, `__mur` donne l'agence (`__mur.AG`), `__mur.va('classement')` montre une page, `__mur.saute()` passe à la suivante.
