# Outils de la bestiole

Essais (Node avec Playwright, site servi sur le port 8800 depuis la racine du dépôt, relais MQTT local en websocket sur le port 8899).

- `tbe.mjs` : un écran et de vraies pages téléphone. Nourrir (mets adoré, détesté, piment), caresser, chatouiller, danser à plusieurs, envie exaucée, premier cadeau, envie ratée, humeurs (faim, bouderie, chagrin), les trois bêtises réparées par les téléphones, le temps qui passe, le sommeil, la page rechargée, un second écran qui recopie. `NT` = nombre de téléphones (3), `PHOTO=1` garde des captures dans `/tmp/bestiole`, `Q` = finesse du rendu (0.4).
- `../essai.html` : la créature seule. `?pelage=roux|neige|nuit|miel`, `&h=joie|content|faim|ennui|seule|boude|pleure|dort|malice`, `&porte=noeud,chapeau,guirlande,lunettes,couronne`, `&zoom=1.85&dy=-0.085` (cadrage des portraits de `img/`, pris en 720 × 720 puis réduits en 480).

Paramètres de l'écran : `?q=1` force la finesse du rendu (0.38 à 1 ; sans lui, elle baisse seule si l'appareil peine), `?relais=ws://…` remplace les relais publics.

Piège du banc : sans carte graphique, l'image avance par à-coups. Les règles suivent l'horloge (moteur.js), les gestes suivent l'image : sur une capture, un geste peut être en retard sur son texte.

## tsouci.mjs : quand rien ne répond

`node tsouci.mjs` (mêmes site 8800 et relais 8899 que `tbe.mjs`). Un invité déjà présenté dans une autre appli de la soirée arrive par l'onglet « Bestiole » : il doit entrer seul, voir les mets et pouvoir en lancer un. Sans écran, sans réseau, puis écran fermé : le téléphone dit ce qui manque, et repart seul quand l'écran revient. Le nom de la bestiole doit rester le même après rechargement de l'écran.
