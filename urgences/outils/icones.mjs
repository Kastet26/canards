/* Fabrique ../icones.js : les pictogrammes cités dans donnees.js (instruments, maux) et quelques autres pour l'habillage.
   Source : game-icons.net (Lorc, Delapouite et contributeurs, licence CC BY 3.0), via le paquet npm @iconify-json/game-icons.
   Usage : npm install @iconify-json/game-icons dans un dossier à part, puis  node icones.mjs <ce dossier>  */
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {createRequire} from 'module';
const ici=path.dirname(fileURLToPath(import.meta.url)),dossier=process.argv[2]||'.';
const jeu=JSON.parse(fs.readFileSync(path.join(dossier,'node_modules/@iconify-json/game-icons/icons.json')));
const URG=createRequire(import.meta.url)(path.join(ici,'../donnees.js'));
const noms=new Set(['heart-organ','heart-beats','lungs','brain','stomach','sleepy','night-sleep','electric','doctor-face','nurse-female','hospital-cross','defibrilate','stethoscope','sticking-plaster','scalpel']);
for(const i of Object.values(URG.I))noms.add(i.ic);for(const m of URG.MAUX)noms.add(m.ic);
const out={},manque=[];
/* un seul tracé par pictogramme, dans un carré de 512, recopié tel quel */
for(const n of[...noms].sort()){const ic=jeu.icons[n];if(!ic){manque.push(n);continue}const m=ic.body.match(/^<path fill="currentColor" d="([^"]+)"\/>$/);if(!m){manque.push(n+' (forme)');continue}out[n]=m[1]}
if(manque.length){console.error('Pictogrammes introuvables :',manque.join(', '));process.exit(1)}
const js='/* Pictogrammes du jeu : game-icons.net, par Lorc, Delapouite et contributeurs, licence CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/).\n   Fichier fabriqué par outils/icones.mjs : ne pas le modifier à la main. Tracés dans un carré de 512. */\nconst ICONES='+JSON.stringify(out)+';\n';
fs.writeFileSync(path.join(ici,'../icones.js'),js);console.log(Object.keys(out).length,'pictogrammes,',Math.round(js.length/1024),'Ko')
