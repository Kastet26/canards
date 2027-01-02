# Crédits : ce qui vient d'autres auteurs

GeoBoum perso est protégé par la mention « Tous droits réservés » de [LICENSE.md](LICENSE.md). **Cette mention ne couvre pas ce qui est listé ici** : ces éléments appartiennent à leurs auteurs et gardent leur propre licence, que chacun peut continuer d'utiliser à ses conditions.

Les textes complets des trois licences les plus courantes sont dans le dossier `licences/` : [MIT](licences/MIT.txt), [Apache 2.0](licences/Apache-2.0.txt) et [SIL Open Font License 1.1](licences/OFL-1.1.txt). Beaucoup de jeux ont aussi leur propre fichier `LICENCES.txt`, plus détaillé, à côté de ce qu'il décrit.

## Bibliothèques

| Bibliothèque | Fichiers | Auteurs | Licence |
|---|---|---|---|
| three.js r147, avec ses passes de post-traitement | `lib/three.min.js`, `lib/bloom.js` | Copyright 2010-2022 Three.js Authors (https://github.com/mrdoob/three.js) | MIT |
| MQTT.js 5.18.0 | `lib/mqtt.min.js` | Copyright (c) 2015-2016 MQTT.js contributors (https://github.com/mqttjs/MQTT.js) | MIT |
| qrcode-generator 1.4.4 | `lib/qrcode.js` | Copyright (c) 2009 Kazuhiko Arase (https://github.com/kazuhikoarase/qrcode-generator) | MIT |
| jsQR 1.4.0 (version réduite) | `demarrer/jsqr.js` | Cosmo Wolfe et contributeurs (https://github.com/cozmo/jsQR) | Apache 2.0 |
| Rapier 3D 0.21 (`@dimforge/rapier3d-compat`) | `chateaux/rapier/` | Dimforge et contributeurs (https://rapier.rs) | Apache 2.0, voir `chateaux/rapier/LICENSE` |
| pico.js, avec sa cascade de détection de visages « facefinder » | `tableau/vision/pico.js`, `tableau/vision/facefinder.bin` | Copyright (c) Nenad Markuš (https://github.com/nenadmarkus/picojs, https://github.com/nenadmarkus/pico) | MIT, voir `tableau/vision/LICENCE.txt` |

Détails : `lib/LICENCES.txt` et `chateaux/LICENCES.txt`.

Le programme des lumières (`lumieres/programme/`, à installer sur le PC) s'appuie sur des bibliothèques Python. **Elles ne sont pas dans le dépôt ni dans le fichier à télécharger** : `lancer.bat` les fait installer par pip, depuis PyPI, sur le PC de la personne. Chacune arrive avec sa propre licence.

| Bibliothèque | Rôle | Auteurs | Licence |
|---|---|---|---|
| TinyTuya | parler aux ampoules et rubans Tuya / Smart Life | Jason Cox (https://github.com/jasonacox/tinytuya) | MIT |
| Eclipse Paho MQTT | liaison avec les écrans par les relais | Roger Light et contributeurs (https://github.com/eclipse-paho/paho.mqtt.python) | EPL 2.0 ou BSD 3 clauses |
| cryptography | chiffrement des messages | The Python Cryptographic Authority et contributeurs (https://github.com/pyca/cryptography) | Apache 2.0 ou BSD 3 clauses |
| NumPy | calcul du rythme de la musique | NumPy Developers (https://numpy.org) | BSD 3 clauses |
| SoundCard | écoute du son du PC | Bastian Bechtold (https://github.com/bastibe/SoundCard) | BSD 3 clauses |
| python-zeroconf | recherche du pont Hue sur le réseau | The python-zeroconf authors (https://github.com/python-zeroconf/python-zeroconf) | LGPL 2.1 ou plus récente |

La page des lumières (`lumieres/`) réutilise MQTT.js et qrcode-generator, cités plus haut, et la police Lilita One, citée plus bas. Détails : `lumieres/LICENCES.txt`.

## Polices

Ce sont des sous-ensembles au format WOFF2, repris de Google Fonts ou des paquets Fontsource, rangés dans le dossier `polices/` du jeu indiqué. Elles restent sous leur licence : SIL Open Font License 1.1, ou Apache 2.0 pour Special Elite.

| Police | Auteurs | Licence | Dossiers |
|---|---|---|---|
| Abril Fatface | Copyright (c) 2011, TypeTogether (www.type-together.com), with Reserved Font Names "Abril" and "Abril Fatface" | SIL OFL 1.1 | `bazar/`, `hypno/`, `imposteur/` |
| Alegreya Sans | Copyright 2013 The Alegreya Sans Project Authors (https://github.com/huertatipografica/Alegreya-Sans) | SIL OFL 1.1 | `chateaux/` |
| Alfa Slab One | Copyright 2016 The Alfa Slab One Project Authors (http://www.jmsole.cl), with Reserved Font Name "Alfa Slab". | SIL OFL 1.1 | `bille/` |
| Anton | Copyright 2020 The Anton Project Authors (https://github.com/googlefonts/AntonFont.git) | SIL OFL 1.1 | `preferes/` |
| Archivo Narrow | Copyright 2019 The Archivo Narrow Project Authors (https://github.com/Omnibus-Type/ArchivoNarrow) | SIL OFL 1.1 | `braquage/` |
| Barlow Condensed | Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow) | SIL OFL 1.1 | `ascenseur/`, `bombe/`, `bouton/`, `bruitages/`, `distributeur/`, `journal/`, `mensonge/`, `missions/`, `ouinon/`, `preferes/`, `repondeur/`, `rythmes/`, `scanner/`, `traducteur/`, `tueur/`, `urgences/` |
| Barlow Semi Condensed | Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow) | SIL OFL 1.1 | `balle/`, `bazar/`, `bouton/`, `bruitages/`, `crime/`, `distributeur/`, `fantome/`, `journal/`, `mensonge/`, `missions/`, `ouinon/`, `repondeur/`, `rythmes/`, `scanner/`, `traducteur/`, `tueur/`, `urgences/`, `vaisseau/` |
| Bebas Neue | Copyright 2019 The Bebas Neue Project Authors (https://github.com/dharmatype/Bebas-Neue) | SIL OFL 1.1 | `braquage/`, `mensonge/`, `ouinon/`, `rythmes/`, `tueur/` |
| Bricolage Grotesque | Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) | SIL OFL 1.1 | `baguette/` et `boissons/` (fichier de `jukebox/`), `bestiole/`, `jukebox/`, `punaise/` |
| Caveat | Copyright 2014 The Caveat Project Authors (https://github.com/googlefonts/caveat) | SIL OFL 1.1 | `lac/`, `photos/` |
| Caveat Brush | Copyright 2015 Google Inc. All Rights Reserved. | SIL OFL 1.1 | `bac/`, `boissons/` (fichier de `bac/`) |
| Cinzel | Copyright 2020 The Cinzel Project Authors (https://github.com/NDISCOVER/Cinzel) | SIL OFL 1.1 | `devin/`, `fantome/` (repris par `espace/`), `pensees/`, `tableau/`, `tombeau/`, `traducteur/`, `voyante/` |
| Cinzel Decorative | Copyright © 2012 Natanael Gama, with Reserved Font Name 'Cinzel' | SIL OFL 1.1 | `devin/`, `voyante/` |
| DSEG7 Classic | Copyright (c) 2018, keshikan (http://www.keshikan.net), with Reserved Font Name "DSEG" | SIL OFL 1.1 | `ascenseur/`, `bombe/`, `bouton/`, `rythmes/` |
| Fredericka the Great | Copyright (c) 2011 by Font Diner, Inc DBA Tart Workshop with Reseved Font Name "Fredericka the Great" | SIL OFL 1.1 | `bac/` |
| Great Vibes | Copyright 2010 The Great Vibes Pro Project Authors (https://github.com/googlefonts/great-vibes) | SIL OFL 1.1 | `magicien/` |
| Grenze Gotisch | Copyright 2020 The Grenze Gotisch Project Authors (https://github.com/Omnibus-Type/Grenze-Gotisch) | SIL OFL 1.1 | `baguette/` (fichier de `chateaux/`), `chateaux/` |
| Inter | Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) | SIL OFL 1.1 | `punaise/` |
| Josefin Sans | Copyright 2010 The Josefin Sans Project Authors (https://github.com/ThomasJockin/JosefinSansFont-master), with Reserved Font Name "Josefin Sans". | SIL OFL 1.1 | `manoir/`, `oscars/` |
| Kalam | Copyright (c) 2014 Indian Type Foundry | SIL OFL 1.1 | `bruitages/`, `repondeur/`, `rythmes/` |
| Kanit | Copyright 2020 The Kanit Project Authors (https://github.com/cadsondemak/kanit) | SIL OFL 1.1 | `plateau/` |
| Lilita One | Copyright (c) 2011 Juan Montoreano, with Reserved Font Names "Lilita One" | SIL OFL 1.1 | `aventure/`, `distributeur/`, `soiree/` |
| Limelight | Copyright (c) 2010 by Sorkin Type Co with Reserved Font Name Limelight. | SIL OFL 1.1 | `bruitages/`, `hypno/`, `manoir/`, `sondage/` |
| Lora | Copyright 2011 The Lora Project Authors (https://github.com/cyrealtype/Lora-Cyrillic), with Reserved Font Name "Lora". | SIL OFL 1.1 | `devin/`, `magicien/`, `nappe/` (repris par `hotte/`), `tableau/`, `voyante/` |
| Ma Shan Zheng | Copyright 2018 The MaShanZheng Project Authors (https://github.com/googlefonts/mashanzheng) | SIL OFL 1.1 | `ombres/` (trois caractères seulement, pour le sceau) |
| Mrs Saint Delafield | Copyright (c) 2004 Alejandro Paul, with Reserved Font Name "Mrs Saint Delafield" | SIL OFL 1.1 | `urgences/` |
| Noto Sans Egyptian Hieroglyphs | Copyright 2022 The Noto Project Authors (https://github.com/notofonts/egyptian-hieroglyphs) | SIL OFL 1.1 | `tombeau/` |
| Nunito | Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito) | SIL OFL 1.1 | `aventure/`, `soiree/` |
| Oswald | Copyright 2016 The Oswald Project Authors (https://github.com/googlefonts/OswaldFont) | SIL OFL 1.1 | `lac/`, `sondage/` |
| Outfit | Copyright 2021 The Outfit Project Authors (https://github.com/Outfitio/Outfit-Fonts) | SIL OFL 1.1 | `cachee/` (repris par `espace/`) |
| Overpass | Copyright 2021 The Overpass Project Authors (https://github.com/RedHatOfficial/Overpass) | SIL OFL 1.1 | `lib/carte-geante/` (lue aussi par `punaise/`) |
| Overpass Mono | Copyright 2021 The Overpass Project Authors (https://github.com/RedHatOfficial/Overpass) | SIL OFL 1.1 | `jukebox/` |
| Oxanium | Copyright 2019 The Oxanium Project Authors (https://github.com/sevmeyer/oxanium) | SIL OFL 1.1 | `vaisseau/` |
| Pacifico | Copyright 2018 The Pacifico Project Authors (https://github.com/googlefonts/Pacifico) | SIL OFL 1.1 | `lac/` (repris par `espace/`) |
| Patrick Hand | Copyright (c) 2012 Patrick Wagesreiter | SIL OFL 1.1 | `bac/` |
| Playfair Display | Copyright 2017 The Playfair Display Project Authors (https://github.com/clauseggers/Playfair-Display), with Reserved Font Name "Playfair Display". | SIL OFL 1.1 | `magicien/`, `oscars/`, `traducteur/` |
| Playwrite FR Moderne | Copyright 2023 The Playwrite Project Authors (https://github.com/TypeTogether/Playwrite) | SIL OFL 1.1 | `bac/` |
| Saira Stencil One | Copyright 2019 The Saira Stencil Project Authors (https://github.com/Omnibus-Type/Saira) | SIL OFL 1.1 | `bombe/`, `crime/`, `repondeur/` |
| Share Tech Mono | Copyright (c) 2012, Carrois Type Design, Ralph du Carrois (www.carrois.com), with Reserved Font Name 'Share' | SIL OFL 1.1 | `braquage/` |
| Shippori Mincho B1 | Copyright 2021 The Shippori Mincho Project Authors (https://github.com/fontdasu/ShipporiMincho) | SIL OFL 1.1 | `ombres/` |
| Special Elite | Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). | Apache 2.0 | `bombe/`, `crime/`, `lac/`, `mensonge/`, `ouinon/`, `repondeur/`, `tueur/` |
| VT323 | Copyright 2011, The VT323 Project Authors | SIL OFL 1.1 | `distributeur/`, `lac/` |
| Zilla Slab | Copyright 2017, The Mozilla Foundation | SIL OFL 1.1 | `bille/` |

Quelques images calculées pour La disparue du lac portent aussi des textes peints avec Alfa Slab One, Anton (SIL OFL 1.1), Permanent Marker (Apache 2.0) et les polices du dossier `lac/polices/` : voir `lac/LICENCES.txt`.

## Pictogrammes et drapeaux

| Élément | Où | Auteurs | Licence |
|---|---|---|---|
| Fluent Emoji | `preferes/ico/`, `lib/carte-geante/ico/`, `france/ico/`, `europe/ico/` (montrés aussi par `punaise/`) | Copyright (c) Microsoft Corporation (https://github.com/microsoft/fluentui-emoji) | MIT, notice dans chaque dossier |
| Pictogrammes de game-icons.net | `chateaux/icones.js`, `urgences/icones.js`, `oscars/icones.js` | Lorc, Delapouite et les autres contributeurs (https://game-icons.net) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Drapeaux des pays d'Europe | `europe/drapeaux/` | Dépôt `hampusborgos/country-flags`, d'après Wikimedia Commons | Domaine public |
| Tracé du logo Spotify | `jukebox/` | Simple Icons (https://simpleicons.org) | CC0 1.0 pour le tracé ; le logo reste une marque de Spotify AB |

## Photos

- **Photos à deviner de L'image cachée** (`cachee/photos/`, 259 photos) : photos publiées sur Flickr par leurs auteurs sous licence [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), retrouvées grâce au jeu de données Open Images (https://storage.googleapis.com/openimages/web/index.html). Elles ont été recadrées au format 3:2 et réduites à 960 × 640 points. Le nom de l'auteur s'affiche à l'écran quand sa photo est dévoilée ; la liste complète (titre d'origine, auteur, adresse de la photo) est dans [cachee/photos/AUTEURS.md](cachee/photos/AUTEURS.md). **Ces photos restent sous licence CC BY 2.0** : chacun peut les reprendre à ces conditions. Les auteurs ne sont pas associés à GeoBoum perso et ne le cautionnent pas. L'aperçu du jeu dans l'accueil (`apercus/cachee.jpg`) montre l'une d'elles, en partie cachée : « 5.18 (13) » par osseous (https://www.flickr.com/photos/osseous/2524068439). Détails : `cachee/LICENCES.txt`.

- **Photos des étages de L'ascenseur** (`ascenseur/img/etages/`, 15 photos, aussi visibles dans `apercus/ascenseur.jpg`) : photos publiées sur Flickr par leurs auteurs sous licence [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), retrouvées grâce au jeu de données Open Images. Elles ont été recadrées, réduites, retouchées, et la page les déforme en direct pour les faire bouger. Les noms des auteurs s'affichent dans les coulisses de l'ascenseur ; la liste complète (titre d'origine, auteur, adresse, retouches) est dans [ascenseur/img/AUTEURS.md](ascenseur/img/AUTEURS.md). **Ces photos restent sous licence CC BY 2.0.** Les auteurs ne sont pas associés à GeoBoum perso et ne le cautionnent pas. L'étage de l'espace (`espace.webp`) vient des ciels de La hotte qui n'existe plus, plus bas.
- **Le portrait du tableau vivant** (`tableau/img/`) : *Portrait d'un jeune homme*, Agnolo Bronzino, vers 1530, huile sur bois. The Metropolitan Museum of Art, New York, collection H. O. Havemeyer, legs de Mme H. O. Havemeyer, 1929 (numéro d'inventaire 29.100.16, https://www.metmuseum.org/art/collection/search/435802). Œuvre du domaine public ; la photographie est mise à disposition par le musée sans restriction (Open Access, CC0 1.0). L'image a été retouchée pour le jeu : yeux redessinés en calques, accessoires ajoutés.

- **Le visage du devin** (`devin/img/visage.webp`, aussi visible dans ses icônes et dans `apercus/devin.jpg`) : calculé pour le projet d'après le visage de base et les expressions de MakeHuman (The MakeHuman team, http://www.makehumancommunity.org), publiés sous CC0 1.0 (domaine public).
- **Le corps et la main du scanner corporel** (`scanner/img/corps.webp`, `scanner/img/main.webp`, aussi visibles dans ses icônes et dans `apercus/scanner.jpg`) : calculés pour le projet d'après le corps humain de base de MakeHuman (`base.obj`, The MakeHuman team, http://www.makehumancommunity.org), publié sous CC0 1.0 (domaine public).
- **Les cartes à jouer du magicien de poche** (`magicien/img/cartes.webp`, `magicien/img/g/`) : « Vector Playing Cards » de Byron Knoll, versées au domaine public par leur auteur (https://code.google.com/archive/p/vector-playing-cards/ , copie : https://github.com/notpeter/Vector-Playing-Cards). Les index K, Q, J ont été remplacés par R, D, V ; le dos des cartes est dessiné pour le projet.

## Cartes et données

Les cartes de Tour du monde (`musique/carte/`), de La France géante (`france/`) et de L'Europe géante (`europe/`) sont calculées pour le projet à partir de données ouvertes. Les images obtenues font partie de GeoBoum perso, mais les données d'origine doivent rester créditées :

- **Relief et fonds marins** : Terrain Tiles (Mapzen, jeu de données ouvert hébergé par Amazon). Mentions demandées par ce jeu de données :
  - ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736;
  - Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017;
  - Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich;
  - Canada terrain data contains information licensed under the Open Government Licence – Canada;
  - Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers;
  - Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration;
  - Mexico terrain data source: INEGI, Continental relief, 2016;
  - New Zealand terrain data Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government (All rights reserved);
  - Norway terrain data © Kartverket;
  - United Kingdom terrain data © Environment Agency copyright and/or database right 2015. All rights reserved;
  - United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.
- **Couleurs du sol vues du ciel** (France et Europe géantes) : © ESA WorldCover project 2021, contient des données Copernicus Sentinel modifiées (2021) traitées par le consortium ESA WorldCover. Licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Côtes, frontières, lacs, fleuves, mers et villes** : Natural Earth (https://www.naturalearthdata.com), domaine public.
- **Cours des fleuves de France** (`france/traces.js`) : © les contributeurs d'OpenStreetMap, via Overture Maps. Ces tracés restent sous licence [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- **Régions, départements et communes de France** : IGN et Insee, par l'API Découpage administratif (https://geo.api.gouv.fr). [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/).
- **Dictionnaire du Petit bac** (`bac/dico.js`) : prénoms du fichier des prénoms de l'Insee (édition 2022) et noms de communes, de départements et de régions de l'API Découpage administratif. Licence Ouverte 2.0. Détails : `bac/LICENCES.txt`.
- **Prix du Bazar de minuit** (`bazar/prix.js`) : prix moyens de vente de détail en France, séries mensuelles de l'Insee (Banque de données macroéconomiques, https://www.insee.fr/fr/plan-du-site/famille-bdm/103157792), relevés par `bazar/outils/prix.py`. Source : Insee. [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Détails : `bazar/LICENCES.txt`.
- **Terre vue de l'espace** (`musique/photo/espace.jpg` et sa vignette) : image calculée pour le projet, dont la planète est habillée d'une image satellite. Source probable : NASA Visible Earth (Blue Marble), d'utilisation libre. L'origine exacte n'a pas été retrouvée dans les sources du projet.
- **Nébuleuse de L'ascenseur** (`ascenseur/img/etages/espace.webp`) : image faite pour le projet à partir des données publiques de la caméra NIRCam du télescope spatial James Webb. Crédit : NASA, ESA, CSA, STScI. Programme 2731 (falaises cosmiques de la Carène). Données du domaine public (https://archive.stsci.edu/data_use.html, https://www.stsci.edu/copyright), recolorées et recadrées. Ni la NASA ni le STScI ne parrainent ce projet.

Détails : `france/LISEZMOI.md`, `europe/LISEZMOI.md` et la partie « Tour du monde » du `README.md`.

Le défi Geopix (`punaise/`) montre ces mêmes cartes de France et d'Europe sur l'écran, et en donne une copie réduite aux téléphones (`punaise/cartes/`, fabriquée par `punaise/outils/cartes_tel.py`) : les mêmes mentions s'y appliquent. Le logo Geopix (`punaise/geopix.webp`) est celui du blog de l'auteur.

## Voix et sons

- **Cassettes de La disparue du lac** (`lac/son/`) : voix de synthèse fabriquées avec Piper (https://github.com/OHF-Voice/piper1-gpl). La voix « siwis » a été entraînée sur la SIWIS French Speech Synthesis Database (Université d'Édimbourg et Idiap, CC BY 4.0), la voix « upmc » sur les données UPMC « Jessica » et « Pierre » du projet MaryTTS (CC BY-SA 4.0). **Les enregistrements de ce dossier peuvent être repris aux conditions de la licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).** Détails : `lac/LICENCES.txt`.
- **Musiques et jingles du Grand plateau télé, des Oscars de la soirée, du Journal télévisé fou, de L'image cachée et du Bazar de minuit** (`plateau/son/`, `oscars/son/`, `journal/son/`, `cachee/son/`, `bazar/son/`) : partitions composées pour ces jeux, jouées par FluidSynth avec la banque de sons FluidR3 GM, Copyright (c) 2000-2002, 2008 Frank Wen, licence MIT. Détails : `plateau/LICENCES.txt`, `oscars/LICENCES.txt`, `journal/polices/LICENCES.txt`, `cachee/LICENCES.txt` et `bazar/polices/LICENCES.txt`.
- **Musique et jingles du Sondage en or massif** (`sondage/son/`) : partitions composées pour ce jeu, jouées par FluidSynth avec la banque de sons FluidR3 GM, Copyright (c) 2000-2002, 2008 Frank Wen, licence MIT. Détails : `sondage/LICENCES.txt`.
- **Musique et ambiances de L'ascenseur** (`ascenseur/son/`) : musique d'attente et airs composés pour la page (sauf la marche nuptiale de Mendelssohn, domaine public), joués par FluidSynth avec la banque de sons FluidR3 GM, Copyright (c) 2000-2002, 2008 Frank Wen, licence MIT ; les ambiances et les animaux sont fabriqués par calcul. Détails : `ascenseur/polices/LICENCES.txt`.
- Tous les autres sons sont fabriqués par le navigateur pendant le jeu, sans fichier. La voix qui lit les consignes est celle de l'appareil.

## Services et marques

- **Spotify** : les titres, les artistes et les pochettes viennent en direct de l'API de Spotify avec le compte de la personne qui joue. Rien n'est enregistré dans le site. Spotify et son logo sont des marques de Spotify AB.
- **YouTube** : les vidéos du karaoké sont lues par le lecteur officiel de YouTube, sans rien par-dessus. YouTube est une marque de Google LLC.
- **LRCLIB** (https://lrclib.net) : les paroles affichées à côté d'une version originale du karaoké sont demandées en direct à ce service libre, sans clé. Rien n'est copié dans le site ; les paroles restent la propriété de leurs auteurs et éditeurs.
- **QR Code** est une marque déposée de DENSO WAVE INCORPORATED.
- **Philips Hue** : le programme des lumières parle au pont Hue de la maison par son interface locale, avec une clé créée en appuyant sur le bouton du pont. Philips et Philips Hue sont des marques de Koninklijke Philips N.V., l'éclairage Hue est conçu par Signify.
- **Tuya et Smart Life** : le programme parle aux ampoules et rubans sur le réseau de la maison. Leurs clés se lisent une fois avec le compte de la personne sur la plateforme de Tuya. Tuya et Smart Life sont des marques de Tuya Inc.

GeoBoum perso n'est affilié à aucune de ces sociétés et n'est approuvé par aucune d'elles.

## Fabriqué pour le projet

Tout le reste a été créé pour GeoBoum perso et relève de [LICENSE.md](LICENSE.md). Les décors, objets, portraits et photos de verres sont des images de synthèse calculées pour le projet, avec Blender ou par programme. Deux exceptions connues : l'image de la Terre citée plus haut, et l'aperçu du mur de photos (`apercus/photos.jpg`), qui montre des images d'essai libres de droits tirées des exemples de scikit-image (NASA et NASA/ESA : domaine public ; les autres : CC0), détaillées dans `photos/LICENCES.txt`. Les outils de fabrication sont dans le dossier `outils/` des jeux.

## Pour les prochains jeux

Tout élément repris ailleurs (bibliothèque, police, pictogramme, image, donnée, son, voix) doit avoir une licence qui permet de le publier, une ligne dans ce fichier et sa notice de licence à côté de lui dans le dépôt.
