/* Banc d'endurance : des gardes entières à toute vitesse (horloge simulée, joueurs injectés, robots maladroits une fois sur huit).
   Signale tout patient où plus aucun geste n'avance pendant 60 s.   N=joueurs (6)  GARDES=nombre de gardes (6)
   Il faut le site sur 8800 et le relais local 8899. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const N=+(process.env.N||6),GARDES=+(process.env.GARDES||6);
const b=await pw.chromium.launch({args:['--no-sandbox']});const errs=[];
const p=await(await b.newContext({viewport:{width:640,height:360}})).newPage();p.on('pageerror',e=>errs.push(e.message+(e.stack||'').slice(0,400)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,400))});
await p.addInitScript(()=>{window.__banc=1;window.__pause=1;let t=10000;performance.now=()=>t;
  window.__av=(s,pas=.05)=>{const n=Math.round(s/pas);for(let k=0;k<n;k++){t+=pas*1000;for(const q of __ecran.J.values())q.vu=t/1000;__ecran.tick(pas)}}});
await p.goto('http://127.0.0.1:8800/urgences/index.html?relais='+encodeURIComponent('ws://127.0.0.1:8899'));await p.waitForTimeout(1500);
const R=await p.evaluate(([N,GARDES])=>{const Q=__ecran,G=Q.G,T=()=>performance.now()/1000,R=[];
  for(let i=0;i<N;i++){const q=Q.nouveau('p'+i,'J'+i);q.c=i;q.cd=i;Q.J.set(q.id,q)}
  const etat=()=>JSON.stringify({ph:Q.ph,pat:G.pat,H:Math.round(G.H),ev:G.ev&&G.ev.type+G.ev.e,chir:G.chir.map(c=>c.p+' '+c.etat+' mal '+c.mal+' '+Q.instDe(c)+' t0 '+(c.t0-T()).toFixed(1)),maux:G.maux.map(m=>m.d.id+' '+m.etat+' '+m.pas+' '+(m.chir||'')),pl:[...Q.J.values()].map(p=>p.id+'['+p.role+']'+p.pan.join(',')+(T()<p.bloque?' BLOQUÉ '+(p.bloque-T()).toFixed(1):''))});
  for(let g=0;g<GARDES;g++){Q.garde();let pat=-1,tPat=0,nPas=-1,tPas=0,bloque=false;
    for(let k=0;k<4000;k++){__av(.5);const t=T();
      if(Q.ph==='brief'||Q.ph==='bilan'){for(const q of Q.J.values())q.pret=true;continue}
      if(Q.ph!=='jeu')break;
      if(G.pat!==pat){pat=G.pat;tPat=t;nPas=-1}
      if(G.nPas!==nPas){nPas=G.nPas;tPas=t}
      if(t-tPas>60&&!G.ev){R.push('BLOQUÉ garde '+g+' : '+etat());bloque=true;break}
      const e=G.ev;
      if(e){for(const q of Q.J.values()){q.roc=e.type==='reveil'?.4:0;q.amp=e.type==='arret'&&e.e===1?.9:.05;if(e.type==='arret'&&e.e===2&&q.choc===null&&Math.random()<.5)q.choc=(Math.random()-.5)*.5}continue}
      for(const q of Q.J.values()){q.roc=0;q.amp=0}
      for(const c of G.chir){if(c.etat==='dem'&&t>=c.t0){if(Math.random()<.5)continue;const id=Q.instDe(c),P=Q.porteurs();
          if(Math.random()<.12){const q=P[Math.random()*P.length|0],x=q&&q.pan[Math.random()*q.pan.length|0];if(x)Q.tend(q,x,t);continue}
          const q=P.find(x=>x.pan.includes(id));if(q)Q.tend(q,id,t)}
        else if(c.etat==='geste'&&Math.random()<.6)Q.opere(Q.J.get(c.p),c.k,t)}}
    R.push('garde '+g+' : '+Q.ph+' sauvés '+G.sauves+' arrêts '+G.arrets+(bloque?' BLOQUÉ':''));if(Q.ph==='perdu')__av(26);if(Q.ph==='fin')__av(1)}
  return R},[N,GARDES]);
console.log(R.join('\n'));console.log(errs.length?errs.slice(0,8):'aucune erreur');await b.close();
