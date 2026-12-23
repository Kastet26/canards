/* Banc du tirage : node outils/tirage.cjs [nombre]. Vérifie des milliers d'affaires : une seule cachette possible avec tous les indices,
   le trajet de la camionnette finit bien dans son quartier, et on n'est pas sûr trop tôt. */
const fs=require('fs'),path=require('path'),d=path.join(__dirname,'..');
const src=['donnees.js','ville.js','affaire.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/if\(typeof module[^\n]*\n?/g,'')).join('\n');
const M=new Function(src+';return{VILLE,nouvelleAffaire,restants,dossier,texteAppel,CAMERAS,QUARTIERS,NB,USAGES,pistesDe,maPart,deposition,BRUITS}')();
const {VILLE,nouvelleAffaire,restants,NB,CAMERAS}=M,N=+process.argv[2]||3000;
for(const asp of[1.25,1.5,1.78,1.9]){console.log('forme',asp);VILLE.BATS.forEach((b,i)=>console.log(' ',String(i+1).padStart(2),VILLE.qBat[i],VILLE.entend(i,asp).join(',')||'RIEN','| antennes',[0,1,2,3].map(a=>VILLE.dAnt(i,a,asp).toFixed(0)).join(' ')))}
let pb=0;const st={r1:0,r2:0,r3:0,n:0,h:Array(NB).fill(0),sans:0,r1s:0,r2s:0,bandes:0,long:[0,0,0,0,0]};
for(let i=0;i<N;i++){const asp=[1.25,1.333,1.6,1.778,1.9][i%5],A=nouvelleAffaire(asp,{h:i%NB});st.n++;st.h[A.h]++;
  const r4=restants(A,4);if(r4.length!==1||r4[0]!==A.h){pb++;if(pb<5)console.log('PAS UNIQUE',A.h,r4,A.reste)}
  if(A.reste[2]===1)st.r3++;if(A.reste[1]>=2)st.r2++;if(A.reste[0]>=4)st.r1++;st.r1s+=A.reste[0];st.r2s+=A.reste[1];if(!A.bruits.length)st.sans++;
  st.bandes+=A.ant.reduce((s,b)=>s+b.n,0)/4;st.long[A.trajet.length]++;
  /* le trajet : passages de la bonne camionnette dans l'ordre, le dernier entre dans le quartier de la cachette */
  const pass=A.cams.flatMap((P,c)=>P.filter(p=>p.v===A.van).map(p=>({...p,c}))).sort((a,b)=>a.t-b.t);
  if(pass.at(-1).vers!==A.q||pass.length!==A.trajet.length||pass.some((p,k)=>p.c!==A.trajet[k])||pass[0].t<0||pass.at(-1).t>58){pb++;if(pb<5)console.log('TRAJET',A.q,A.depart,A.trajet,pass)}
  if(!CAMERAS[pass[0].c].q.includes(A.depart)){pb++;console.log('DEPART',A.depart,pass[0])}
  for(const P of A.cams){if(new Set(P.map(p=>p.t)).size!==P.length){pb++;console.log('HEURES EN DOUBLE')}if(P.some(p=>p.t>59||p.t<0)){pb++;console.log('HEURE HORS VIDEO',P.map(p=>p.t))}}
  if(A.eaux.length!==5||!A.eaux.includes(A.h)){pb++;console.log('EAUX')}
  if(new Set(A.tem.map(t=>t.p)).size!==6){pb++;console.log('TEMOINS')}
  /* le partage : à 1, 2, 3, 5, 8 et 12 joueurs, chaque élément va à quelqu'un et à un seul */
  for(const n of[1,2,3,4,5,8,12]){const L=M.pistesDe(n),vu={T:new Set,C:new Set,A:new Set},nb={vol:0,eaux:0};L.forEach((l,j)=>{const rangs={};for(const p of'TCAE'){const por=L.map((x,k)=>x.includes(p)?k:-1).filter(k=>k>=0);rangs[p]=[por.indexOf(j),por.length]}
      const D=M.dossier(A,l,rangs,4);for(const t of D.T||[]){if(vu.T.has(t[0]))pb++;vu.T.add(t[0])}for(const c of D.C||[]){if(vu.C.has(c[0]))pb++;vu.C.add(c[0])}for(const f of D.A?.f||[]){if(vu.A.has(f[0]))pb++;vu.A.add(f[0])}if(D.A?.vol)nb.vol++;if(D.A?.eaux)nb.eaux++});
    if(vu.T.size!==6||vu.C.size!==7||vu.A.size!==16||nb.vol!==1||nb.eaux!==1){pb++;if(pb<9)console.log('PARTAGE',n,vu.T.size,vu.C.size,vu.A.size,nb)}}}
console.log(N,'affaires, problèmes :',pb,'| sûr au 3e appel',(st.r3/N*100).toFixed(1)+' %','| au moins 2 possibles après le 2e',(st.r2/N*100).toFixed(1)+' %','| au moins 4 après le 1er',(st.r1/N*100).toFixed(1)+' %');
console.log('restants moyens après appel 1 :',(st.r1s/N).toFixed(1),'après appel 2 :',(st.r2s/N).toFixed(1),'| bâtiments par anneau',(st.bandes/N).toFixed(1),'| sans bruit',st.sans,'| longueur du trajet',st.long.join(' '),'| cachettes',st.h.join(' '));
const A=nouvelleAffaire(1.778);console.log(JSON.stringify({h:A.h+1,q:A.q,sosie:A.sosie+1,ant:A.ant,bruits:A.bruits,van:A.van,depart:A.depart,trajet:A.trajet,eaux:A.eaux.map(x=>x+1),reste:A.reste,pas:A.pas}));
console.log(M.texteAppel(A,1,'Léa').join(' / '),'|',M.texteAppel(A,2,'Léa').join(' / '));console.log(A.tem.map(t=>M.deposition(t.s,t.x)[0]).join('\n'));
process.exit(pb?1:0);
