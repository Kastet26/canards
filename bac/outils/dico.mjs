/* Fabrique ../dico.js à partir de mots.txt, du fichier des prénoms de l'Insee et des communes de l'API Géo.
   node dico.mjs nat2022.csv communes.json departements.json regions.json
   Prénoms : https://www.insee.fr/fr/statistiques/7633685 ; communes : https://geo.api.gouv.fr/communes?fields=nom,population */
import fs from 'fs';import vm from 'vm';import path from 'path';import {fileURLToPath} from 'url';
const ici=path.dirname(fileURLToPath(import.meta.url)),[nat,com,dep,reg]=process.argv.slice(2),lit=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const BAC=vm.runInNewContext(fs.readFileSync(ici+'/../regles.js','utf8')+';BAC');
const S={},met=(r,m)=>{const E=S[r]||(S[r]=new Set());for(const k of[BAC.cle(m),BAC.cleBrute(m)])if(k)E.add(k)};
let r='';for(const l of fs.readFileSync(ici+'/mots.txt','utf8').split('\n')){if(l.startsWith('#'))continue;const t=l.match(/^\[(\w+)\]/);if(t){r=t[1];continue}for(const m of l.split(','))if(m.trim())met(r,m.trim())}
const N={};for(const l of fs.readFileSync(nat,'utf8').split('\n').slice(1)){const[,p,,n]=l.split(';');if(p&&p!=='_PRENOMS_RARES')N[p]=(N[p]||0)+ +n}
for(const p in N)if(N[p]>=500&&p.length>1)met('prenom',p);
for(const c of lit(com))if((c.population||0)>=2000)met('ville',c.nom);
for(const d of[...lit(dep),...lit(reg)])met('region',d.nom);
const T=Object.keys(S).map(k=>k+':"'+[...S[k]].sort().join(' ')+'"');
fs.writeFileSync(ici+'/../dico.js','/* Fabriqué par outils/dico.mjs : ne pas modifier à la main. Prénoms : Insee, fichier des prénoms 2022. Communes : API Découpage administratif. Licence Ouverte. */\nBAC.charge({'+T.join(',\n')+'});\n');
for(const k in S)console.log(k,S[k].size);
