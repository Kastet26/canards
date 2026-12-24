# L'Europe géante : la carte et les données

Le jeu lui-même est dans `lib/carte-geante/` (voir son LISEZMOI), commun avec La France géante. Ce dossier ne contient que ce qui est propre à l'Europe.

| Fichier | Contenu |
| --- | --- |
| `pays.js` | réglages du jeu : distances des ronds, thèmes, manches, textes, villes repères |
| `questions.js` | les 199 questions, une par ligne |
| `traces.js` | contours des pays, îles, mers et massifs demandés, cours des fleuves |
| `carte/` | les images de la carte : `base` (jour), `masques`, `pentes`, `lumieres`, `autour` |
| `drapeaux/` | les 37 drapeaux des questions, aux vraies proportions |
| `vues/` | une vue du ciel par lieu (images Sentinel-2, 320 px) |
| `ico/` | les pictogrammes des questions (Fluent Emoji de Microsoft, licence MIT) |

## Corriger ou ajouter une question

Le plus simple : modifier la ligne dans `questions.js`. `x` et `y` vont de 0 à 1 dans le carré de la carte : 4 160 km de côté, projection européenne ETRS89-LAEA (EPSG:3035), coin en haut à gauche à x = 2 490 km, y = 5 510 km. `img` remplace le pictogramme par une image (un drapeau) ; `type:'zone'` et `zone` allument un contour de `traces.js`, `type:'fleuve'` et `fleuve` un cours d'eau.

Pour une nouvelle position, mieux vaut repasser par les outils : `contenu.py` contient toutes les questions avec leur longitude et leur latitude ; `donneesE.py` projette chaque point et trace les contours et les fleuves ; `siteE.py <dossier europe>` réécrit `questions.js` et `traces.js`.

Dans `pays.js`, `cadre` laisse un peu de marge en haut et en bas du carré : le cap Nord et Malte sont tout au bord, et leur rond d'or doit tenir dans l'image.

## Refaire la carte

Les outils sont dans les fichiers du projet, `jeux-au-sol/sources/europe/scripts/` (Python : rasterio, pyproj, shapely, scipy, opencv). Ils reprennent les fonctions de peinture de La France géante (`sources/france/scripts/rendu.py`).

1. `fetchE.py` télécharge les altitudes et les fonds marins (Terrain Tiles, dalles « terrarium »), les couleurs sans nuage (ESA WorldCover 2021, images Sentinel-2) et les traits de Natural Earth (1:10 000 000, point de vue français).
2. `grillesE.py` assemble le tout en EPSG:3035 ; `carteE.py` peint la carte : couleurs du satellite, relief ombré, fonds marins, Europe en couleurs sur les terres voisines grisées. La Russie est en couleurs jusqu'à l'Oural, la Thrace turque et Chypre aussi.
3. Les Alpes, les Pyrénées et les Carpates sont tracés d'après le relief (altitude lissée au-dessus d'un seuil), et les lumières de nuit sont calculées d'après les zones bâties et les villes de Natural Earth (ce n'est pas une photo de nuit). Ces deux calculs n'ont pas d'outil à part : leurs résultats sont gardés dans `jeux-au-sol/sources/europe/donnees/` (`massifs.json`, `lumieres.npz`), à recopier dans `europe/out/` et `grid/` avant l'étape 4.
4. `donneesE.py` : contours et fleuves, suivis de la source à l'embouchure sur les mêmes lignes que la carte peinte. `controle.py` dessine tout sur la carte pour vérifier à l'œil.
5. `drapeaux.mjs` : drapeaux. `vuesE.py <dossier>` : vues du ciel. `siteE.py <dossier europe> textures` écrit les images de `carte/` et les fichiers du jeu.

## Sources et licences

- Altitudes et fonds marins : Mapzen Terrain Tiles (données ouvertes, dont SRTM, GMTED, ETOPO1).
- Couleurs : ESA WorldCover 2021, mosaïque Sentinel-2 sans nuage, © ESA, contient des données Copernicus Sentinel modifiées, CC BY 4.0.
- Côtes, frontières, fleuves, lacs, villes : Natural Earth, domaine public.
- Drapeaux : dessins du dépôt `hampusborgos/country-flags`, d'après Wikimedia Commons (domaine public).
- Pictogrammes : Fluent Emoji de Microsoft, licence MIT.
