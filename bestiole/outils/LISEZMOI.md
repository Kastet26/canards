# Outils de la bestiole

Essais (Node avec Playwright, site servi sur le port 8800 depuis la racine du dépôt, relais MQTT local en websocket sur le port 8899).

- `tbe.mjs` : un écran et de vraies pages téléphone. Nourrir (mets adoré, détesté, piment), caresser, chatouiller, danser à plusieurs, envie exaucée, premier cadeau, envie ratée, humeurs (faim, bouderie, chagrin), les trois bêtises réparées par les téléphones, le temps qui passe, le sommeil, la page rechargée, un second écran qui recopie. `NT` = nombre de téléphones (3), `PHOTO=1` garde des captures dans `/tmp/bestiole`, `Q` = finesse du rendu (0.4).
- `../essai.html` : la créature seule. `?pelage=roux|neige|nuit|miel`, `&h=joie|content|faim|ennui|seule|boude|pleure|dort|malice`, `&porte=noeud,chapeau,guirlande,lunettes,couronne`, `&zoom=1.85&dy=-0.085` (cadrage des portraits de `img/`, pris en 720 × 720 puis réduits en 480).

Paramètres de l'écran : `?q=1` force la finesse du rendu (0.38 à 1 ; sans lui, elle baisse seule si l'appareil peine), `?relais=ws://…` remplace les relais publics.

Piège du banc : sans carte graphique, l'image avance par à-coups. Les règles suivent l'horloge (moteur.js), les gestes suivent l'image : sur une capture, un geste peut être en retard sur son texte.
