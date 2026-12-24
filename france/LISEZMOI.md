# La France géante : la carte et les données

Le jeu lui-même est dans `lib/carte-geante/` (voir son LISEZMOI). Ce dossier ne contient que ce qui est propre à la France.

| Fichier | Contenu |
| --- | --- |
| `pays.js` | réglages du jeu : distances des ronds, thèmes, manches, textes, villes repères |
| `questions.js` | les 193 questions, une par ligne |
| `traces.js` | cours des fleuves et contours des régions, départements et massifs demandés |
| `carte/` | les images de la carte : `base` (jour), `masques`, `pentes`, `lumieres`, `autour` |
| `vues/` | une vue du ciel par lieu (images Sentinel-2, 320 px) |
| `ico/` | les pictogrammes des questions (Fluent Emoji de Microsoft, licence MIT) |

## Corriger ou ajouter une question

Le plus simple : modifier la ligne dans `questions.js`. `x` et `y` vont de 0 à 1 dans le carré de la carte (1 200 km de côté, projection Lambert 93, coin en haut à gauche à 71 km est, 7 178 km nord).

Pour une nouvelle position, mieux vaut repasser par les outils : `questions_src.py` contient toutes les questions avec leur longitude, leur latitude et la commune attendue ; `questions.py` projette chaque point et vérifie auprès de geo.api.gouv.fr qu'il tombe bien dans cette commune ; `site.py` réécrit `questions.js`, `traces.js` et copie les pictogrammes.

## Refaire la carte

Les outils sont dans les fichiers du projet, `jeux-au-sol/sources/france/scripts/` (Python : rasterio, pyproj, shapely, scipy, opencv, pyarrow).

1. `fetch.py` télécharge les altitudes et les fonds marins (Terrain Tiles, dalles « terrarium »), les couleurs sans nuage (ESA WorldCover 2021, images Sentinel-2) et l'occupation du sol (bâti, eau).
2. `grilles.py` assemble le tout en Lambert 93 ; `carteF.py` peint la carte : couleurs du satellite, relief ombré, fonds marins, France en couleurs sur les pays voisins grisés.
3. `donnees.py base|masques|pentes|lumieres|autour <dossier>` écrit les images de `carte/`. Les lumières de nuit viennent du bâti, pas d'une photo de nuit.
4. `rivieres.py` puis `fleuves.py` : cours des fleuves d'après OpenStreetMap (jeu Overture Maps), suivis de la source à l'embouchure. `zones.py` : régions et départements (IGN, Insee), massifs tirés du relief.
5. `vues.py <dossier>` : les vues du ciel.

## Sources et licences

- Altitudes et fonds marins : Terrain Tiles (SRTM, EU-DEM, ETOPO1), données ouvertes.
- Couleurs et occupation du sol : ESA WorldCover 2021, qui contient des données Copernicus Sentinel modifiées, licence CC BY 4.0.
- Fleuves : © les contributeurs d'OpenStreetMap, via Overture Maps, licence ODbL.
- Limites : IGN et Insee (licence ouverte), Natural Earth (domaine public).
