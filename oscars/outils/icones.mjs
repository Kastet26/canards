/* Fabrique ../icones.js : les pictogrammes cités dans categories.js, et quelques autres pour l'habillage.
   Source : game-icons.net (Lorc, Delapouite et contributeurs, licence CC BY 3.0), via le paquet npm @iconify-json/game-icons.
   Usage : npm install @iconify-json/game-icons dans un dossier à part, puis  node icones.mjs <ce dossier>  */
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {createRequire} from 'module';
const ici=path.dirname(fileURLToPath(import.meta.url)),dossier=process.argv[2]||'.';
const jeu=JSON.parse(fs.readFileSync(path.join(dossier,'node_modules/@iconify-json/game-icons/icons.json')));
const T=createRequire(import.meta.url)(path.join(ici,'../categories.js'));
const noms=new Set(['envelope','theater-curtains','rose','thumb-up','star-medal','smartphone','sound-on','sound-off','stopwatch','public-speaker','party-popper','beveled-star']);
for(const c of T.CATEGORIES)noms.add(c.ic);for(const i of T.IC_LIBRES)noms.add(i);noms.add(T.GRAND_PRIX.ic);for(const d of T.DISCOURS)noms.add(d[1]);
const out={},manque=[];
for(const n of[...noms].sort()){const ic=jeu.icons[n];if(!ic){manque.push(n);continue}const m=ic.body.match(/^<path fill="currentColor" d="([^"]+)"\/>$/);if(!m){manque.push(n+' (forme)');continue}out[n]=m[1]}
if(manque.length){console.error('Pictogrammes introuvables :',manque.join(', '));process.exit(1)}
const js='/* Pictogrammes des Oscars : game-icons.net, par Lorc, Delapouite et contributeurs, licence CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/).\n   Fichier fabriqué par outils/icones.mjs : ne pas le modifier à la main. Tracés dans un carré de 512. */\nconst ICONES='+JSON.stringify(out)+';\n';
fs.writeFileSync(path.join(ici,'../icones.js'),js);console.log(Object.keys(out).length,'pictogrammes,',Math.round(js.length/1024),'Ko')
