/* Banc de l'écran : captures par scène, horloge simulée, joueurs injectés (pas de vrais téléphones).
   S=scènes séparées par des virgules (accueil, vide, brief, jeu, vig, faux, indice, gueri, bas, eternue, reveil0 à 2, arret0 à 4, bilan, perdu, fin, victoire)  N=joueurs  VW VH=taille  X=suffixe  PAT=patient (0 à 3)  ECRAN=mur|sol  COMP=complication  MAUX=maux voulus (ex. chat,fourmis)
   Il faut le site sur 8800 (python3 -m http.server 8800 à la racine du dépôt) et le relais local 8899. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const W=+(process.env.VW||1280),H=+(process.env.VH||720),N=+(process.env.N||4),X=process.env.X||'',S=(process.env.S||'accueil,brief,jeu').split(','),PAT=+(process.env.PAT||0),DOS=process.env.DOS||'/home/user/shots',EC=process.env.ECRAN||'sol',COMP=process.env.COMP||'',MAUX=(process.env.MAUX||'').split(',').filter(Boolean);
const b=await pw.chromium.launch({args:['--no-sandbox']});const errs=[];
const p=await(await b.newContext({viewport:{width:W,height:H}})).newPage();p.on('pageerror',e=>errs.push(e.message+(e.stack||'').slice(0,400)));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text().slice(0,600))});
/* horloge à la main : __av(s) fait avancer le jeu de s secondes */
await p.addInitScript(()=>{window.__banc=1;window.__pause=1;let t=10000;performance.now=()=>t;window.__av=(s,pas=.05)=>{const n=Math.round(s/pas);for(let k=0;k<n;k++){t+=pas*1000;for(const q of __ecran.J.values())q.vu=t/1000;__ecran.image()}}});
await p.goto('http://127.0.0.1:8800/urgences/index.html?ecran='+EC+'&relais='+encodeURIComponent('ws://127.0.0.1:8899'));await p.waitForTimeout(1500);await p.addStyleTag({content:'#barre,#gg-retour,a[href*="menu.html"]{display:none!important}'});
const NOMS=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Sacha'];
await p.evaluate(([N,NOMS])=>{NOMS.slice(0,N).forEach((n,i)=>{const q=__ecran.nouveau('p'+i,n);q.c=[1,2,0,3,4,5,6,8,9,7,10,11][i];q.cd=q.c;__ecran.J.set(q.id,q)})},[N,NOMS]);
for(const s of S){const t=Date.now();await p.evaluate(([s,PAT,COMP,MAUX])=>{const Q=__ecran,G=Q.G,J=[...Q.J.values()],T=()=>performance.now()/1000;
  /* MAUX : les maux qu'on veut voir (les autres sont marqués « déjà vus », donc tirés en dernier) */
  const veut=()=>{if(MAUX.length){G.vus.clear();for(const m of URG.MAUX)if(!MAUX.includes(m.id))G.vus.add(m.id)}};
  const lance=()=>{veut();Q.garde();if(COMP)G.comps[PAT]=COMP;veut();if(PAT)Q.patient(PAT);else if(COMP||MAUX.length){Q.patient(0)}Q.demarre()};
  /* un pas complet : le bon assistant passe l'instrument, le chirurgien fait son geste */
  const pas=(n=1)=>{for(let k=0;k<n;k++){__av(.5);for(const c of G.chir){if(c.etat!=='dem')continue;const id=Q.instDe(c),q=Q.porteurs().find(x=>x.pan.includes(id));if(q)Q.tend(q,id,T())}__av(.4);for(const c of G.chir)if(c.etat==='geste'){Q.J.get(c.p).gp=.6;__av(.2);Q.opere(Q.J.get(c.p),c.k,T())}__av(.3)}};
  if(s==='accueil'){J.slice(0,2).forEach(q=>q.pret=true);__av(3);return}
  if(s==='vide'){Q.J.clear();__av(3);return}
  if(s==='brief'){Q.garde();if(COMP)G.comps[PAT]=COMP;if(PAT||COMP)Q.patient(PAT);__av(9);return}
  if(s==='jeu'){lance();__av(2.5);pas(4);__av(.6);const c=G.chir[0],id=Q.instDe(c),q=Q.porteurs().find(x=>x.pan.includes(id));if(q)Q.tend(q,id,T());Q.J.get(c.p).gp=.55;__av(.5);return}
  if(s==='vig'){lance();__av(2.5);pas(1);__av(.6);const c=G.chir[0],id=Q.instDe(c),q=Q.porteurs().find(x=>x.pan.includes(id));if(q)Q.tend(q,id,T());Q.J.get(c.p).gp=.55;__av(.5);return}
  if(s==='faux'){lance();__av(3);pas(1);const q=Q.porteurs()[0],id=q.pan.find(i=>!G.chir.some(c=>Q.instDe(c)===i));Q.tend(q,id,T());__av(.6);return}
  if(s==='indice'){lance();__av(3);pas(2);__av(10);return}
  if(s==='gueri'){lance();__av(2.5);pas(3);__av(.3);return}
  if(s==='bas'){lance();__av(3);pas(2);G.H=17;__av(1.2);return}
  if(s==='eternue'){lance();__av(3);pas(2);Q.lance('eternue',T());__av(1.2);return}
  if(s==='reveil0'||s==='reveil1'||s==='reveil2'){lance();__av(3);pas(2);Q.lance('reveil',T());if(s==='reveil0'){__av(2);return}J.forEach(q=>{q.roc=.4;q.amp=.1});__av(Q.DUR.reveil[0]+(s==='reveil1'?2.2:5));return}
  if(s.startsWith('arret')){lance();__av(3);pas(2);G.H=0;__av(.2);if(s==='arret0'){__av(1.5);return}J.forEach(q=>{q.amp=.75});__av(Q.DUR.arret[0]+1.6);if(s==='arret1')return;__av(.8);J.forEach(q=>{q.amp=0});if(s==='arret2'){__av(1.3);return}
    __av(3.3);J.forEach((q,i)=>{q.choc=s==='arret4'&&i>0?1.2:.1});__av(2);return}
  if(s==='bilan'){lance();__av(3);pas(30);__av(2.5);return}
  if(s==='perdu'){lance();__av(3);pas(2);J[1%J.length].faux=3;Q.perdu();__av(6);return}
  if(s==='fin'){lance();J.forEach((q,i)=>{q.passes=7-i;q.soins=i%2?3:1;q.faux=i});G.sauves=2;Q.perdu();Q.phase('fin');__av(4);return}
  if(s==='victoire'){lance();J.forEach((q,i)=>{q.passes=7-i;q.soins=i%2?3:1;q.faux=i});G.sauves=4;G.arrets=2;Q.victoire();__av(4);return}
 },[s,PAT,COMP,MAUX]);await p.screenshot({path:DOS+'/ur_'+s+X+'.jpg',type:'jpeg',quality:88});console.log(s,Date.now()-t,'ms')}
console.log(errs.length?errs.slice(0,8):'aucune erreur');await b.close();
