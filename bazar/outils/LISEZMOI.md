# Le bazar de minuit : les outils

Tout ce qui se voit et s'entend dans le jeu est fabriqué par les scripts de ce dossier. Rien n'est repris d'ailleurs, sauf les prix (Insee),
les deux polices et la banque de sons FluidR3 GM qui joue les partitions (voir `../LICENCES.txt` et `../polices/LICENCES.txt`).

## Les prix

`prix.py` relève les vrais prix : pour chaque produit de `../catalogue.js`, il lit la série mensuelle de l'Insee dont le numéro est dans
la fiche (« Prix moyens de vente de détail », accès public sans compte ni clé) et réécrit `../prix.js`, en centimes, avec le mois du relevé.

```
python3 prix.py        # 47 prix du dernier mois publié, quelques secondes
```

À relancer quand on veut : l'Insee publie vers le 15 de chaque mois les prix du mois précédent. Un produit qui n'a pas de prix pour ce
mois-là (les produits de saison) est laissé de côté par l'outil, et le jeu ne le sort pas. La liste des séries disponibles est sur
https://www.insee.fr/fr/plan-du-site/famille-bdm/103157792 : on peut ajouter un produit s'il a sa série, pas autrement.

## Les images

Il faut Blender en module Python (`pip install bpy`, Python 3.11) et `pip install numpy pillow OpenEXR`.

| Script | Rôle |
|---|---|
| `kit.py` | Les briques communes : matières, formes (boîte, cylindre, tour, tube, tore, texte, grille), lampes, caméra. |
| `boutique.py` | La boutique : comptoir, présentoir de velours, caisse en laiton, étagères, gramophone. Quatre lumières calculées à part (`amb`, `spot`, `lune`, `ens`) pour que la page les mélange en direct. |
| `objets.py` | Les 47 produits, modélisés sans marque, posés un par un sur le présentoir et calculés dans la lumière de la boutique, sur fond transparent, avec leur ombre. Les cagettes sont inclinées vers le public (`INC`), comme à l'étal. |
| `melange.py` | Conversion des rendus en images pour la page : les quatre lumières (`img/boutique-*.webp`), les objets (`img/o/`), les vignettes (`img/v/`) et les repères (`img/scene.js`). |

```
SPP=150 python boutique.py rendus/                      # 16 minutes sur 4 cœurs
ZONE=1120,1020,1760,1250 python boutique.py rendus/zone   # ne recalcule qu'un rectangle (ici le présentoir) : 40 secondes
python melange.py apercu rendus/ essai.jpg .6 1 .6 .25  # juger un rendu : forces des quatre lumières
python melange.py images rendus/ ../img
SPP=24 ECH=.5 python objets.py brouillon/               # tous les produits en brouillon : 2 minutes 30
python melange.py objets brouillon/ ../img planche.jpg  # une planche pour les relire d'un coup d'œil
SPP=72 ECH=1.25 python objets.py objets/ [noms…]         # en belle qualité : 40 secondes par produit
python melange.py objets objets/ ../img
```

Pour ajouter un produit : une fonction `@objet('nom')` dans `objets.py` (elle peut le construire à n'importe quelle taille, il est mis à
l'échelle du présentoir), une ligne dans `../catalogue.js` (même nom, titre avec la quantité du relevé, notice, numéro de la série Insee),
`python3 prix.py`, puis les deux dernières commandes. `melange.py objets` avec un troisième argument n'écrit que la planche de contrôle.

Pièges rencontrés : la boîte englobante d'une courbe (les tubes) n'est pas fiable dans Blender en module, il faut passer par son maillage ;
un reflet de velours blanc rend le présentoir rose pâle sous le projecteur (le reflet est teinté en rouge) ; l'ombre large que l'objet
laisse sur tout le présentoir fait une plaque sombre sur les cartes, elle est donc effacée loin de l'objet dans les vignettes.

## Le son

`musique.py` écrit les partitions (MIDI, avec `mido`), les fait jouer par FluidSynth avec la banque FluidR3 GM
(`apt install fluidsynth fluid-soundfont-gm`, licence MIT) et calcule les bruitages (timbre de la caisse, clochette de la porte, imprimante
à tickets) avec numpy. Il faut aussi `scipy` et `ffmpeg`.

```
python musique.py ../son            # tout : 6 boucles et 19 bruitages, 20 secondes
python musique.py ../son caisse lot # quelques-uns seulement
```

Les boucles sont rendues trois fois de suite et on garde le tour du milieu ; leur durée exacte est dans `TOURS` de `../sons.js` : si un
tempo change ici, il faut le changer là-bas aussi.

## Les bancs d'essai

Site servi sur le port 8800 (`python3 -m http.server 8800` à la racine du dépôt), relais MQTT local sur 8899 (aedes), Playwright.

```
node vue.mjs                       # planche de captures de l'écran, joueurs factices (CAP, NJ, ECRAN=mur|sol, VW, VH, QUOI)
node tel.mjs                       # une partie entière, vraies pages téléphone, robots qui touchent les vrais boutons
NT=12 DUREE=1 node tel.mjs         # douze téléphones, partie normale
LENT=1 MUET=2 node tel.mjs         # un joueur tape sans valider, un autre ne fait rien
ARRIVE=1 DEPART=1 REJOUE=1 node tel.mjs
```

`tel.mjs` sort en erreur si une page plante, si la partie ne va pas au bout ou si une règle n'est pas respectée : trop cher = zéro point,
le plus près sous le prix marque le plus, le prix payé aux soldes est celui que le téléphone affichait, les points du téléphone sont ceux
de l'écran, et rien ne se dévoile sur un téléphone avant que le prix ne tombe à l'écran.
