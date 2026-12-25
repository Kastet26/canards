/* Débit des répliques : caractères par seconde au rythme tranquille (1,3). Au-dessus de 13, c'est trop serré pour lire à voix haute.
   node debit.mjs [seuil] */
import fs from 'fs';import vm from 'vm';
const src=fs.readFileSync(new URL('../scenes.js',import.meta.url),'utf8')+';globalThis.FILMS_BASE=FILMS_BASE';vm.runInThisContext(src);
const seuil=+(process.argv[2]||13);let trop=0,n=0;
for(const F of FILMS_BASE){if(F.repliques.length!==F.textes[0].l.length)console.log('!!',F.cle,'répliques',F.repliques.length);
  for(const T of F.textes){if(T.l.length!==F.repliques.length)console.log('!!',F.cle,T.n,'a',T.l.length,'lignes pour',F.repliques.length,'répliques');
    T.l.forEach((l,i)=>{const r=F.repliques[i];if(!r)return;const d=r.d*1.3,cs=l.replace(/[ …]/g,'').length/d;n++;if(cs>seuil){trop++;console.log(F.cle.padEnd(8),T.n.padEnd(22),(i+1)+' '+r.q,cs.toFixed(1)+' c/s',d.toFixed(1)+' s',l)}})}}
console.log(trop+' répliques sur '+n+' au-dessus de '+seuil+' c/s');
