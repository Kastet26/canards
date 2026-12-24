# Carte géante : le moteur des jeux à ballotins sur une carte

Une grande carte en relief est projetée au sol. Une question s'affiche, chacun pose son ballotin (un petit sac de sable) là où il pense que c'est, puis la nuit tombe, un projecteur cherche et la réponse s'allume avec ses ronds d'or, d'argent et de bronze. Le jeu ne voit pas les ballotins : chacun compte ses points, sans arbitre, et tout s'enchaîne tout seul.

Ce dossier contient tout ce qui est commun. Un jeu (`france/`, `europe/`) n'apporte que sa carte, ses questions et ses réglages.

| Fichier | Rôle |
| --- | --- |
| `carte.js` | la carte (WebGL, un seul calcul par image) : jour, nuit et lumières des villes, mer qui bouge, projecteur, zone éclairée, nuages, rotation |
| `jeu.js` | le déroulé, les panneaux, les dessins par-dessus la carte, les réglages, le tirage des questions |
| `sons.js` | musique et bruitages calculés (aucun fichier son, aucune voix) |
| `style.css` | les panneaux, inspirés de ceux de la route, et la fiche des réglages |
| `polices/` | Overpass (licence OFL) |
| `ico/` | les pictogrammes du déroulé (Fluent Emoji de Microsoft, licence MIT) |

## Faire un nouveau jeu

Copier `france/index.html` (mêmes éléments, mêmes identifiants) et charger, dans cet ordre : `pays.js`, `questions.js`, `traces.js`, puis `../lib/carte-geante/carte.js`, `sons.js`, `jeu.js`. `../lib/image-sol.js` reste dans le `<head>` (réglage de l'image, touches → et ←, niveau de départ).

Toutes les positions sont des `x, y` de 0 à 1 dans le carré de la carte, depuis le coin en haut à gauche. Le moteur ne connaît aucune projection : c'est l'outil qui fabrique les données qui projette.

### `pays.js` : `window.PAYS`

| Champ | Contenu |
| --- | --- |
| `cle` | nom court, sert de clé aux réglages gardés (`<cle>_reg`, `<cle>_vus`) |
| `titre`, `textes.sous`, `textes.intro`, `textes.pose`, `textes.fin` | les textes de l'accueil, de la consigne et de la fin |
| `textes.titres` | paliers du classement final : `[part du maximum, titre, pictogramme]`, du meilleur au dernier (le dernier à 0) |
| `km` | côté du carré en kilomètres |
| `cadre` | `[x0, y0, x1, y1]` : la partie du carré qu'il faut toujours voir en entier |
| `rappelSurCarte` | facultatif, `true` si le bas de la carte, au milieu, ne porte rien d'utile : sur une image carrée, le rappel retourné s'y pose et la carte est plus grande |
| `carte.base` | l'image de jour du carré |
| `carte.masques` | image PNG, trois couches. Rouge : distance à la côte (128 sur le trait de côte, plus clair en mer, saturé vers 12 km), pour la houle. Vert : les fleuves dessinés. Bleu : distance à la frontière (plus de 128 à l'intérieur du pays), pour le liseré de nuit et les lumières des villes |
| `carte.pentes` | relief sous forme de directions (x vers la droite, y vers le bas, z vers le haut, codés de 0 à 255) : lumière rasante du matin et du phare |
| `carte.lumieres` | les lumières des villes, en gris |
| `carte.autour` | `{src, boite:[x0, y0, x1, y1]}` : les alentours, moins fins, et leur place dans les mêmes unités (ils remplissent un écran large) |
| `ico`, `vues` | dossiers des pictogrammes et des vues du ciel ; `picto` : pictogramme de l'accueil |
| `cercles` | `[[km, points] × 3]` : ronds d'or, d'argent, de bronze autour d'un lieu |
| `bandes` | `[[km, points] × 3]` : bandes de part et d'autre d'un fleuve |
| `pres` | `[km, points]` : bande de bronze autour d'une zone (dedans : 3 points) |
| `cats` | `[[clé, nom] …]` : les thèmes (on peut en retirer dans les réglages) |
| `parType` | facultatif, `{zone:2}` : combien de questions d'un type autre que « lieu » dans une même manche (1 sinon) |
| `nuit` | le thème dont une question peut se jouer de nuit |
| `manches` | `[{nom, mot} × 3]` |
| `rose` | où poser la rose des vents (elle tourne avec la carte) |
| `reperes` | `[[nom, x, y] …]` : villes nommées quand la réponse s'affiche, et où le projecteur fait semblant de chercher |

Les distances sont multipliées par 1,3 pour les enfants et 0,75 pour les experts.

### `questions.js` : `window.QUESTIONS`

Une question par ligne : `{id, niv, cat, type, q, court, rep, x, y, info, ico}`.

- `niv` : 1 facile, 2 moyen, 3 expert. `cat` : une clé de `cats`.
- `type:'lieu'` : un point `x, y`. `type:'fleuve'` avec `fleuve:'<clé>'`, `type:'zone'` avec `zone:'<clé>'` : tracés de `traces.js` (`x, y` restent utiles : c'est là que le projecteur s'arrête).
- `q` : la question. `court` : sa version courte pour le rappel du bas. `rep` : le nom écrit sur le panneau d'entrée de ville. `info` : la phrase lue avec la réponse.
- `ico` : nom d'un fichier de `ico` (sans `.webp`). `img` (facultatif) : une image à la place du pictogramme, par exemple un drapeau ; ses proportions sont gardées. `vue:1` : une vue du ciel `vues/<id>.webp` existe.

### `traces.js` : `window.TRACES`

`{fleuves:{loire:[x, y, x, y, …]}, zones:{r53:[[x, y, …], …]}}`. Un fleuve va de la source à l'embouchure (il se dessine dans ce sens). Une zone est une liste d'anneaux (îles comprises), le premier étant le principal.

## Essais

Dans l'adresse : `?auto=1` lance sans clic, `?banc=1` arrête l'affichage continu (on avance l'horloge avec `G.avance(s)` ou `G.jusqu('reponse')`, puis `G.rend()`), `?q=id1,id2` impose des questions, `?twist=envers` ou `nuit`, `?manche=1`, `?forme=c`, `?public=e|f|x`, `?nq=`, `?temps=`, `?vit=4`. `G.montre(question)` affiche directement une réponse.

Les outils qui fabriquent la carte et les données de La France géante sont décrits dans `france/LISEZMOI.md`.
