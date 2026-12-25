/* Vérifie les textes du jeu (textes.js) après une retouche :  node verif.mjs
   - chaque situation a ses quatre champs, f tient en 16 mots, a en 18, c en 4 ;
   - aucun mot imposé en double, aucun mot imposé présent dans une situation (on l'entendrait sans que le joueur l'ait placé) ;
   - assez de mots par famille pour une manche de six messages sans répétition. */
import fs from 'fs';
const X={};new Function('X',fs.readFileSync(new URL('../textes.js',import.meta.url),'utf8')+';Object.assign(X,{SITUATIONS,MOTS,TORDUS,TONS,PANNES,NIVEAUX,REFUS,GAGES})')(X);
const net=t=>t.toLocaleLowerCase('fr-FR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim(),nb=t=>t.split(/\s+/).filter(m=>/[\p{L}\p{N}]/u.test(m)).length;
const E=[];
X.SITUATIONS.forEach((s,i)=>{for(const k of['q','f','c','a'])if(typeof s[k]!=='string'||!s[k].trim())E.push('situation '+(i+1)+' : champ '+k+' manquant');
  if(nb(s.f)>16)E.push('situation '+(i+1)+' : bêtise trop longue ('+nb(s.f)+' mots) : '+s.f);if(nb(s.a)>18)E.push('situation '+(i+1)+' : annonce trop longue ('+nb(s.a)+' mots) : '+s.a);if(nb(s.c)>4)E.push('situation '+(i+1)+' : rappel trop long : '+s.c)});
const qs=X.SITUATIONS.map(s=>s.q);qs.forEach((q,i)=>{if(qs.indexOf(q)!==i)E.push('deux situations pour « '+q+' »')});
const tous=[...Object.values(X.MOTS).flat(),...Object.values(X.TORDUS).flat()],vus=new Set();
for(const m of tous){const n=net(m);if(vus.has(n))E.push('mot en double : '+m);vus.add(n)}
const textes=X.SITUATIONS.map(s=>' '+net([s.q,s.f,s.c,s.a].join(' '))+' ');
for(const m of tous){const n=net(m);for(const v of[n,n+'s',n+'x']){const i=textes.findIndex(t=>t.includes(' '+v+' '));if(i>=0){E.push('« '+m+' » figure dans la situation '+(i+1)+' ('+X.SITUATIONS[i].q+')');break}}}
for(const[f,L]of Object.entries(X.MOTS)){if(L.length<12)E.push('famille '+f+' : moins de douze mots');if(!X.TORDUS[f]||X.TORDUS[f].length<6)E.push('famille '+f+' : moins de six mots tordus')}
if(X.NIVEAUX.length!==4)E.push('il faut quatre niveaux');if(X.TONS.length<12)E.push('moins de douze tons');if(X.GAGES.length<8)E.push('moins de huit gages');
console.log(X.SITUATIONS.length+' situations, '+Object.values(X.MOTS).flat().length+' mots, '+Object.values(X.TORDUS).flat().length+' mots tordus, '+X.TONS.length+' tons, '+X.REFUS.length+' tampons, '+X.GAGES.length+' gages');
console.log(E.length?E.join('\n'):'Tout est bon.');process.exit(E.length?1:0);
