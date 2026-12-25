/* L'image cachée : contrôle des données. node outils/verif.mjs [--tout]
   Chaque réponse a sa famille, cinq leurres possibles sans jamais un mot interdit, et chaque photo son fichier. */
import fs from 'fs';import vm from 'vm';import path from 'path';import {fileURLToPath} from 'url';
const D=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),ctx={module:{}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(D+'/photos.js','utf8')+';this.PHOTOS=PHOTOS',ctx);vm.runInContext(fs.readFileSync(D+'/leurres.js','utf8')+';this.L={FAMILLES,GENERIQUES,CONFUS,SUR_MESURE,GAGES,leurres}',ctx);
const {PHOTOS}=ctx,{FAMILLES,GENERIQUES,CONFUS,SUR_MESURE,leurres}=ctx.L;let mal=0;const dit=x=>{mal++;console.log('  ✗',x)};
const tous=new Set(FAMILLES.flatMap(f=>f[1].split('|')));
const non=r=>{const s=new Set([r]);for(const g of CONFUS){const L=g.split('|');if(L.includes(r))L.forEach(x=>s.add(x))}for(const g of GENERIQUES){const[a,b]=g.split('>'),L=b.split('|');if(a===r)L.forEach(x=>s.add(x));else if(L.includes(r))s.add(a)}return s};
const reps=new Set();
for(const p of PHOTOS){if(reps.has(p.r))dit('réponse en double : '+p.r);reps.add(p.r);if(!tous.has(p.r))dit('sans famille : '+p.r);if(!fs.existsSync(D+'/photos/'+p.f+'.webp'))dit('fichier absent : '+p.f);
  if(!(p.z&&p.z.length===4&&p.z[2]>p.z[0]&&p.z[3]>p.z[1]))dit('boîte : '+p.r);
  const N=non(p.r),vus=new Set();for(let i=0;i<40;i++){const L=leurres(p.r);if(L.length!==5||new Set(L).size!==5)dit('pas cinq leurres : '+p.r+' → '+L);for(const x of L){if(N.has(x))dit('leurre interdit pour '+p.r+' : '+x);vus.add(x)}}
  if(process.argv.includes('--tout'))console.log(p.r.padEnd(26),p.n,'|',leurres(p.r).join(' · '),'|',vus.size,'possibles')}
for(const k in SUR_MESURE){if(!reps.has(k))dit('sur mesure sans photo : '+k);if(SUR_MESURE[k].split('|').filter(x=>!non(k).has(x)).length<5)dit('sur mesure trop court : '+k)}
for(const g of CONFUS)for(const x of g.split('|'))if(!tous.has(x)&&!Object.values(SUR_MESURE).some(s=>s.split('|').includes(x)))dit('mot de CONFUS inconnu des familles : '+x);
for(const f of fs.readdirSync(D+'/photos'))if(f.endsWith('.webp')&&!PHOTOS.some(p=>p.f+'.webp'===f))dit('photo sans fiche : '+f);
console.log(PHOTOS.length+' photos, '+tous.size+' réponses possibles, '+(mal?mal+' défauts':'aucun défaut'));process.exit(mal?1:0);
