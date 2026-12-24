# Bancs des missions secrètes

Le site servi sur 8800 depuis la racine du dépôt (`python3 -m http.server 8800`) et un relais MQTT local en websocket sur 8899 (aedes, voir `sources/salon/bancs/broker.mjs` dans les fichiers du projet).

- `node tmoteur.mjs` : les règles seules, sans navigateur. Horloge et hasard simulés, une soirée de quatre heures (`N=12` pour douze agents).
- `PARTIE=soiree node tmi.mjs` : le mur et de vraies pages de téléphone. Mission, piège, démasqué, joker, contact, téléphone fermé puis rouvert, mur fermé puis rouvert, téléphone sans la clé.
- `PARTIE=grand node tmi.mjs` : écran qui recopie, seconde fenêtre, opération générale, vote, dévoilement, nouvelle soirée.
- `S=ok,signal F=tab,pc node cap.mjs` : captures du mur dans chaque état (`S`) et chaque format (`F`).
- `node icones.mjs` : refait les icônes.

Dans la console du mur, `__mur` donne l'agence (`__mur.AG`), `__mur.va('classement')` montre une page, `__mur.saute()` passe à la suivante.
