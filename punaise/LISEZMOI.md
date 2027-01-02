# Le défi Geopix (`punaise/`)

Une carte en relief sur le grand écran, une question, et chacun pose sa punaise sur la carte de son téléphone. Le plus près gagne, puis « Le savais-tu ? ». Règles du jeu : voir la partie « Le défi Geopix » du `README.md` à la racine.

## Les fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html`, `ecran.js`, `ecran.css` | L'écran : télé, mur, ou tablette posée sur la table pour 2 à 4 joueurs. |
| `m.html`, `manette.js`, `manette.css` | Le téléphone ou la tablette d'un joueur. |
| `habillage.css` | Le style, commun aux deux : couleurs, polices, arrondis, couleur du jeu. C'est le style commun GeoBoum ; s'il change, on ne touche que ce fichier. |
| `regles.js` | Les règles, sans affichage : distance à la réponse, points, bonus, joker, tirage des questions. Marche aussi dans Node. |
| `textes.js` | Tous les textes qu'on peut vouloir retoucher : annonces, commentaires, récompenses, gages. |
| `sons.js` | Les sons, fabriqués dans le navigateur (copie de `lib/carte-geante/sons.js`, avec quelques sons de plus). |
| `cartes/` | Les cartes des téléphones (jour et nuit) et, pour l'écran, une petite image qui dit où sont la mer et l'étranger. |
| `polices/` | Bricolage Grotesque et Inter (licence OFL). |
| `outils/` | Les bancs d'essai et le script qui fabrique `cartes/`. |

Les cartes de l'écran, les questions, les tracés des fleuves et des régions et le moteur d'affichage ne sont pas copiés ici : le jeu lit ceux de La France géante et de L'Europe géante (`france/`, `europe/`, `lib/carte-geante/carte.js`). Une question corrigée là-bas l'est donc ici aussi. Ces trois dossiers ne doivent pas être modifiés pour ce jeu.

## Comment l'écran et les téléphones se parlent

Par les relais MQTT de `relais.js`, sujet `jeuxausol-punaise-v1/<code>/`. Le téléphone publie sur `j/<id>` ses gestes numérotés, répétés jusqu'à ce que l'écran les confirme : `P` prêt, `R` réglage, `X` punaise `[x, y]` (en parts de carte, de 0 à 1), `J` joker, `V` valider, `S` suite, `N` nouvelle partie. L'écran publie pour chaque joueur, sur `r/<id>`, tout ce que son téléphone doit montrer (`att` salon, `clap` annonce, `jeu` question, `rep` réponse, `fin`). Le téléphone n'a donc ni les questions ni les réponses avant la fin du temps.

La punaise est envoyée pendant qu'on la déplace, et l'écran garde la dernière reçue : valider n'est pas obligatoire, cela sert seulement à finir la question plus vite quand tout le monde a validé.

## Les points (`regles.js`)

`BAREMES` donne, pour chaque carte et chaque sorte de réponse (lieu, fleuve, zone), le rayon du « dans le mille » et la distance qui divise les points par 2,7. `PUBLICS` élargit ou resserre ce barème (Enfants × 1,35, Experts × 0,7) et choisit le niveau des questions de chaque manche. `BONUS` : 20 points pour le plus près. Le joker et la dernière question multiplient par deux.

## Essayer sans invités

À la racine du dépôt : `python3 -m http.server 8800`, et un relais MQTT local sur le port 8899 (par exemple aedes avec un serveur WebSocket). Puis, dans `punaise/outils/`, avec Playwright :

- `node partie.mjs <sortie> "<paramètres>" <joueurs> <largeur> <hauteur> <appareil>` joue une partie entière avec de vraies pages de téléphone, photographie chaque étape et contrôle que les points des téléphones sont ceux de l'écran.
- `node vue.mjs <sortie> <largeur> <hauteur> "<paramètres>" <joueurs> <étapes>` photographie l'écran seul, étape par étape, avec de faux joueurs.

Paramètres d'adresse utiles sur l'écran : `relais=ws://127.0.0.1:8899`, `vit=3` (trois fois plus vite), `q=identifiant,identifiant` (questions imposées), `twist=envers` ou `twist=nuit`, `dbl=1`, `c` `d` `p` `t` `s` (réglages), `banc=1` (l'horloge n'avance que sur ordre : `G.avance(secondes)`).

`python3 outils/cartes_tel.py` refait les images de `cartes/` à partir des cartes de `france/` et d'`europe/`.
