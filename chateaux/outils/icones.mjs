/* Fabrique ../icones.js. Source : game-icons.net (Lorc, Delapouite et contributeurs, CC BY 3.0), via le paquet npm @iconify-json/game-icons.
   Usage : npm install @iconify-json/game-icons dans un dossier à part, puis node icones.mjs <ce dossier> */
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const ici=path.dirname(fileURLToPath(import.meta.url)),jeu=JSON.parse(fs.readFileSync(path.join(process.argv[2]||'.','node_modules/@iconify-json/game-icons/icons.json')));
const noms={lion:'lion',loup:'wolf-head',boulet:'cannon-ball',baril:'barrel',grappe:'stone-pile',meule:'cheese-wedge',ruche:'beehive',couronne:'crown',catapulte:'catapult',vent:'windsock',ruine:'castle-ruins',chateau:'castle',abeille:'bee'},out={},manque=[];
for(const[k,n]of Object.entries(noms)){const ic=jeu.icons[n],m=ic&&ic.body.match(/^<path fill="currentColor" d="([^"]+)"\/>$/);if(!m){manque.push(n);continue}out[k]=m[1]}
if(manque.length){console.error('introuvables :',manque.join(', '));process.exit(1)}
fs.writeFileSync(path.join(ici,'../icones.js'),'/* Pictogrammes du jeu : game-icons.net, par Lorc, Delapouite et contributeurs, licence CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/).\n   Fichier fabriqué par outils/icones.mjs : ne pas le modifier à la main. Tracés dans un carré de 512. */\nconst ICONES='+JSON.stringify(out)+';\n');console.log(Object.keys(out).length,'pictogrammes');
