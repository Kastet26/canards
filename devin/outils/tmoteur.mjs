/* Joue des milliers de parties simulées :  node tmoteur.mjs [parties] [erreurs] [obscurs]
   Le joueur simulé pense à un personnage, répond d'après sa fiche avec des hésitations, et se trompe franchement « erreurs » fois. */
import fs from'fs';import path from'path';import{fileURLToPath}from'url';import{Worker,isMainThread,parentPort,workerData}from'worker_threads';
const ICI=path.dirname(fileURLToPath(import.meta.url));globalThis.window=globalThis;for(const f of['base.js','moteur.js'])(0,eval)(fs.readFileSync(path.join(ICI,'..',f),'utf8'));
const alea=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function lot({n,err,mode,g}){const rnd=alea(g),B=window.BASE,D=window.Devin(B,{rnd,w:+process.env.W||undefined,max:+process.env.MAX||undefined}),N=D.N,pop=[...Array(N).keys()].filter(i=>B.pop[i]>(mode==='stars'?'1':'0')),R={n:0,ok1:0,ok:0,q:0,tue:0,vu:0,vuT:0,rates:[],min:99,max:0,ms:0,d1:{}};
  for(let j=0;j<n;j++){D.zero();const c=mode==='obscurs'||(mode==='mixte'&&rnd()<.3)?(rnd()*N)|0:pop[(rnd()*pop.length)|0];let faux=new Set(),e,k=0,essais=0,fini=false,err2=0;while(faux.size<err)faux.add((rnd()*14)|0);
    while(!fini){const t0=performance.now();e=D.suite();R.ms=Math.max(R.ms,performance.now()-t0);if(k===0)R.d1[e.texte]=(R.d1[e.texte]||0)+1;
      if(e.type==='nom'){essais++;if(e.i===c){R.ok++;if(essais===1)R.ok1++;R.q+=k;R.min=Math.min(R.min,k);R.max=Math.max(R.max,k);if(err2){R.vuT+=err2;const l=D.contre(c);R.vu+=l.filter(x=>D.reponses()[x.n-1].faux).length}fini=true}else{D.refuse(e.i);if(essais>=3||k>=34){fini=true;if(R.rates.length<12)R.rates.push(D.noms[c]+' (dit '+D.noms[e.i]+')')}}continue}
      const v=e.type==='tue'?(e.i===c?.97:.02):D.M[e.k*N+c];let oui=rnd()<v;/* la fiche elle-même peut se tromper */let r;const x=rnd();if(x<.09)r=2;else if(x<.2)r=oui?1:3;else r=oui?0:4;
      let f=false;if(faux.has(k)&&e.type==='question'&&r!==2&&(v<.1||v>.9)){r=4-r;f=true;err2++}
      D.repond(e,r);if(f)D.reponses()[D.reponses().length-1].faux=1;k++;if(k>40)fini=true}
    R.n++}return R}
if(!isMainThread)parentPort.postMessage(lot(workerData));
else{const n=+(process.argv[2]||2000),err=+(process.argv[3]||0),mode=process.argv[4]||'connus',W=4,t=Date.now();
  const rs=await Promise.all([...Array(W)].map((_,i)=>new Promise((ok,ko)=>{const w=new Worker(fileURLToPath(import.meta.url),{workerData:{n:Math.ceil(n/W),err,mode,g:1000+i*77}});w.on('message',ok);w.on('error',ko)})));
  const s=k=>rs.reduce((a,r)=>a+r[k],0),N=s('n');console.log(`${N} parties, ${err} erreur(s), ${mode} : trouvé ${(100*s('ok')/N).toFixed(1)} % (du premier coup ${(100*s('ok1')/N).toFixed(1)} %), ${(s('q')/s('ok')).toFixed(1)} questions en moyenne (${Math.min(...rs.map(r=>r.min))} à ${Math.max(...rs.map(r=>r.max))}), erreurs signalées ${s('vu')}/${s('vuT')}, choix le plus long ${Math.max(...rs.map(r=>r.ms)).toFixed(0)} ms, ${((Date.now()-t)/1000).toFixed(0)} s`);
  console.log('ratés :',rs.flatMap(r=>r.rates).slice(0,14).join(' ; '));const d={};rs.forEach(r=>{for(const k in r.d1)d[k]=(d[k]||0)+r.d1[k]});console.log('premières questions :',Object.entries(d).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>k+' '+v).join(' | '))}
