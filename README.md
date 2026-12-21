# Course de canards à secouer

Jeu de groupe pour vidéoprojecteur au sol. L'écran montre une rivière avec des canards en caoutchouc. Chaque invité scanne le QR code avec son téléphone, choisit un prénom et une couleur, puis secoue son téléphone pour faire avancer son canard. Aucun compte ni application à installer.

## Lancer une partie

1. Sur le PC relié au projecteur, ouvrir https://kastet26.github.io/canards/ dans Chrome ou Edge.
2. Cliquer sur « Plein écran et son ».
3. Les invités scannent le QR code affiché au sol (ou ouvrent le lien avec le code de la course).
4. Le départ part tout seul 20 secondes après l'arrivée du 2e joueur. Personne n'a besoin de rester à l'ordinateur.

Pendant la course : « STOP » (on ne bouge plus, sinon le canard recule), « TURBO » (on secoue à fond). Le classement s'affiche à l'arrivée, puis une nouvelle course recommence seule.

Si un téléphone ne donne pas accès à ses capteurs, un gros bouton à taper remplace les secousses.

## Fonctionnement

- `index.html` + `ecran.js` : l'écran de course (three.js).
- `m.html` + `manette.js` : la manette du téléphone.
- `relais.js` : liaison entre l'écran et les téléphones par des relais MQTT publics et gratuits (EMQX, HiveMQ, Mosquitto). L'écran se branche sur tous, chaque téléphone sur un seul avec repli automatique.
- Le bouton « Nouveau code » change le code de la course.

Les messages ne contiennent que le prénom choisi, la couleur et l'intensité des secousses.

## Bibliothèques

Voir `lib/LICENCES.txt` (three.js, MQTT.js, qrcode-generator, toutes sous licence MIT).
