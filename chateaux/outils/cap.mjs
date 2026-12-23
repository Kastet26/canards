/* Captures de l'écran par état, à horloge simulée. S = états séparés par des virgules (salle, vide, annonce, jeu, chute, bilan, fin), K manche, N joueurs,
   VW VH taille, X suffixe, ECRAN mur|sol, SEC secondes de combat, OUT dossier. Site servi sur 8800 depuis la racine du dépôt, relais local sur 8899 (../../braquage/outils/broker.cjs). */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const E=process.env,W=+(E.VW||1280),H=+(E.VH||720),N=+(E.N||4),K=+(E.K||0),S=(E.S||'salle').split(','),X=E.X||'',OUT=E.OUT||'/home/user/shots';
const b=await pw.chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[];
const p=await(await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:+(E.DPR||1)})).newPage();p.on('pageerror',e=>errs.push(e.message+(e.stack||'').slice(0,500)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,500))});
await p.addInitScript(()=>{window.__banc=1;window.__pause=1;let t=10000;performance.now=()=>t;
  /* avance de s secondes ; seule la dernière image est dessinée */
  window.__av=(s,pas=1/30)=>{const n=Math.max(1,Math.round(s/pas)),R=SCENE.R,r=R.render;for(let k=0;k<n;k++){t+=pas*1000;for(const q of __ecran.J.values())q.vu=t/1000;R.render=k<n-1?()=>{}:r;__ecran.image()}R.render=r}});
await p.goto(`http://127.0.0.1:8800/chateaux/index.html?ecran=${E.ECRAN||'mur'}&relais=${encodeURIComponent('ws://127.0.0.1:8899')}`);await p.waitForFunction(()=>window.__ecran&&__ecran.pret2&&SCENE.pretes()&&__ecran.relaisOk>=0,null,{timeout:60000});await p.addStyleTag({content:'#barre,#credit,#geogame-retour{display:none!important}'});
await p.evaluate(([N,K])=>{const Q=__ecran;Q.manche0=K;['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Sacha'].slice(0,N).forEach((n,i)=>Q.complet({id:'p'+i,n,eq:i%2}));Q.salle()},[N,K]);await p.waitForFunction(()=>SCENE.pretes());
for(const s of S){const t=Date.now();await p.evaluate(([s,SEC,K])=>{const Q=__ecran,tous=()=>[...Q.CAMPS[0],...Q.CAMPS[1]];
  /* des joueurs simulés : ils visent puis tirent comme les robots */
  const joue=(s)=>{for(const p of tous())if(!p.robot){p.robot=2;p.prochain=Q.TJ+Math.random()*2}__av(s);for(const p of tous())if(p.robot===2)p.robot=0};
  if(s==='vide'){Q.J.clear();Q.salle();__av(6);return}if(s==='salle'){joue(4);return}if(s==='depart'){Q.pret();__av(1.2);return}
  if(s==='annonce'){Q.partie(K);__av(1.8);return}if(s==='jeu'){if(Q.ph!=='jeu'){Q.partie(K);__av(5.6)}joue(SEC);tous().forEach((p,i)=>{if(!p.robot&&p.arme>=1)p.vise={p:.45+.06*i,a:.7+.05*i}});__av(.1);return}
  if(s==='chute'||s==='effondre'){if(Q.ph!=='jeu'){Q.partie(K);__av(5.6);joue(SEC)}PHYS.abat(1);__av(s==='chute'?3.6:2.1);return}
  if(s==='vignette'){/* image de l'accueil : sans texte, un donjon qui s'écroule */Q.partie(K);__av(5.6);joue(SEC);SCENE.vise();SCENE.vise=()=>{};PHYS.abat(1);document.getElementById('hud').style.display='none';__av(2.5);return}
  if(s==='bilan'){__av(2.2);return}
  if(s==='fin'){Q.scores=[1,1];if(Q.ph!=='jeu'){Q.lance(K);__av(5.6)}joue(SEC);tous().forEach((p,i)=>{p.st.pierres+=14+i*3;p.st.eau+=i;p.st.volee=Math.max(p.st.volee,9+i)});PHYS.abat(0);__av(9);return}},[s,+(E.SEC||9),K]);
  await p.screenshot({path:`${OUT}/ch_${s}${K}${X}.jpg`,type:'jpeg',quality:90});console.log(s,Date.now()-t,'ms')}
console.log(errs.length?errs.slice(0,6):'aucune erreur');await b.close();
