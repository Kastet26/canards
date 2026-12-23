/* Banc de l'écran : captures par scène, horloge simulée, joueurs injectés (pas de vrais téléphones).
   S=scènes séparées par des virgules  N=joueurs  VW VH=taille  X=suffixe  SECT=secteur (0 à 4)
   Il faut le site sur 8800 (python3 -m http.server 8800 à la racine du dépôt) et le relais local 8899 (broker.mjs). */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const W=+(process.env.VW||1280),H=+(process.env.VH||720),N=+(process.env.N||4),X=process.env.X||'',S=(process.env.S||'accueil,jeu').split(','),SECT=+(process.env.SECT||0),DOS=process.env.DOS||'/home/user/shots';
const b=await pw.chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[];
const p=await(await b.newContext({viewport:{width:W,height:H}})).newPage();p.on('pageerror',e=>errs.push(e.message+(e.stack||'').slice(0,300)));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text().slice(0,600))});
/* horloge à la main : __av(s) fait avancer le jeu de s secondes, en ne dessinant vraiment que la dernière image */
await p.addInitScript(()=>{window.__banc=1;window.__pause=1;let t=10000;performance.now=()=>t;window.__av=(s,pas=.05)=>{const n=Math.round(s/pas);for(let k=0;k<n;k++){t+=pas*1000;for(const q of __ecran.J.values())q.vu=t/1000;const C=SCENE.R,r=C.render;if(k<n-1)C.render=()=>{};try{__ecran.image()}finally{C.render=r}}}});
await p.goto('http://127.0.0.1:8800/vaisseau/index.html?relais='+encodeURIComponent('ws://127.0.0.1:8899'));await p.waitForTimeout(2500);await p.addStyleTag({content:'#barre,#gg-retour,a[href*="menu.html"]{display:none!important}'});
const NOMS=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Sacha'];
await p.evaluate(([N,NOMS])=>{NOMS.slice(0,N).forEach((n,i)=>{const q=__ecran.nouveau('p'+i,n);q.c=[1,2,0,3,4,5,6,8,9,7,10,11][i];q.cd=q.c;__ecran.J.set(q.id,q)})},[N,NOMS]);
for(const s of S){const t=Date.now();await p.evaluate(([s,SECT])=>{const Q=__ecran,G=Q.G,J=[...Q.J.values()],T=()=>performance.now()/1000;
  const lance=()=>{Q.mission();G.sect=SECT;SCENE.secteur(SECT,true);Q.brief();Q.demarre()};
  if(s==='accueil'){J.slice(0,2).forEach(q=>q.pret=true);__av(3);return}
  if(s==='brief'){Q.mission();G.sect=SECT;SCENE.secteur(SECT,true);Q.brief();__av(4);return}
  if(s==='jeu'){lance();__av(7);/* un ordre réussi, un raté */const o=[...G.ord.values()][0];if(o){const k=G.ctl.get(o.c);Q.action(Q.J.get(k.p),k.id,o.v,T())}__av(.12);return}
  if(s==='tard'){lance();G.pv=Math.ceil(G.pvMax*.4);__av(3);for(const o of G.ord.values())o.fin=T()+.3,SCENE.MEN.get(o.k).d=T()+.3-o.t0;__av(.75);return}
  if(s==='feu'){lance();G.pv=Math.ceil(G.pvMax*.2);for(let i=0;i<6;i++){__av(2.5);const o=[...G.ord.values()][i%2];if(o){o.fin=T()+.2;SCENE.MEN.get(o.k).d=T()+.2-o.t0}G.pv=Math.max(2,G.pv)}__av(3);return}
  if(s==='meteores'||s==='pirates'||s==='eruption'){lance();__av(2);Q.lanceAlerte(s,T());const d={meteores:6,pirates:8,eruption:8.6}[s];J.forEach(q=>{q.amp=s==='meteores'?.6:0;q.face=1});if(s==='pirates')J[1].amp=.5;__av(d);return}
  if(s==='saut'){lance();__av(2);G.charge=G.cible;Q.pretSaut();J.slice(1).forEach(q=>q.tenu=true);__av(2);return}
  if(s==='hyper'){lance();__av(1);Q.pretSaut();Q.hyper();__av(2.2);return}
  if(s==='hyper2'){lance();__av(1);Q.pretSaut();Q.hyper();__av(3.6);return}
  if(s==='boum1'||s==='boum2'||s==='boum3'){lance();__av(2);G.pv=0;Q.detruit();__av({boum1:1.6,boum2:3.1,boum3:9}[s]);return}
  if(s==='fin'){lance();J.forEach((q,i)=>{q.ok=7-i;q.fait=3+i;q.rate=i});G.reussis=31;G.rates=9;G.sect=2;Q.detruit();Q.phase('fin');__av(4);return}
  if(s==='victoire'){lance();J.forEach((q,i)=>{q.ok=7-i;q.fait=3+i;q.rate=i});G.reussis=61;G.rates=9;G.sect=4;Q.pretSaut();Q.hyper();__av(6.6);__av(4);return}
 },[s,SECT]);await p.screenshot({path:DOS+'/vs_'+s+X+'.jpg',type:'jpeg',quality:88});console.log(s,Date.now()-t,'ms')}
console.log(errs.length?errs.slice(0,8):'aucune erreur');await b.close();
