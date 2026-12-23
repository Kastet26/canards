/* Banc des départs et des arrivées en cours de partie (horloge simulée, joueurs injectés) : un joueur disparaît, un autre embarque, puis tout le monde s'en va.
   Il faut le site sur 8800 et le relais local 8899. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const b=await pw.chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[];
const p=await(await b.newContext({viewport:{width:800,height:450}})).newPage();p.on('pageerror',e=>errs.push(e.message+(e.stack||'').slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.addInitScript(()=>{window.__pause=1;window.__absents=new Set();let t=10000;performance.now=()=>t;window.__av=(s,pas=.05)=>{const n=Math.round(s/pas);for(let k=0;k<n;k++){t+=pas*1000;for(const q of __ecran.J.values())if(!__absents.has(q.id))q.vu=t/1000;const C=SCENE.R,r=C.render;C.render=()=>{};try{__ecran.image()}finally{C.render=r}}}});
await p.goto('http://127.0.0.1:8800/vaisseau/index.html?relais='+encodeURIComponent('ws://127.0.0.1:8899'));await p.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0,null,{timeout:60000});
const r=await p.evaluate(()=>{const Q=__ecran,G=Q.G,S=[],ok=(c,x)=>S.push((c?'ok   ':'RATÉ ')+x),T=()=>performance.now()/1000;
  const coherent=x=>{let bon=true;for(const o of G.ord.values()){const k=G.ctl.get(o.c);if(!Q.J.has(o.p)||!k||!Q.J.has(k.p))bon=false}for(const k of G.ctl.values())if(!Q.J.has(k.p))bon=false;for(const q of Q.J.values())for(const id of q.pan)if(!G.ctl.has(id))bon=false;ok(bon,x+' : ordres et commandes cohérents ('+G.ord.size+' ordres, '+G.ctl.size+' commandes, '+Q.J.size+' joueurs)')};
  ['Léa','Tom','Jules','Maëlle'].forEach((n,i)=>{const q=Q.nouveau('p'+i,n);q.c=q.cd=i;Q.J.set(q.id,q)});
  Q.mission();Q.brief();Q.demarre();__av(6);ok(Q.ph==='jeu'&&G.ord.size>=3,'partie lancée à 4');coherent('départ');
  __absents.add('p1');__av(9);ok(Q.J.size===3&&!Q.J.has('p1'),'Tom parti après 8 s de silence');coherent('après le départ de Tom');
  const faux={publish(){}};Q.recoit(SUJET+Q.code+'/j/n1',{id:'n1',n:'Nina',c:5,x:[]},faux);const nina=Q.J.get('n1');ok(!!nina&&nina.poste>=0&&nina.pan.length>0,'Nina embarque en cours de partie avec un poste ('+(nina&&nina.pan.length)+' commandes)');
  __av(6);ok(!!nina.o||nina.ok+nina.rate>0,'Nina a reçu un ordre');coherent('après l’arrivée de Nina');
  const pv=G.pv;__av(40);ok(G.pv<pv||Q.ph!=='jeu','sans personne pour agir, la coque encaisse ('+pv+' → '+G.pv+', phase '+Q.ph+')');
  for(const q of Q.J.values())__absents.add(q.id);__av(9);ok(Q.J.size===0,'tout le monde est parti');__av(17);ok(Q.ph==='attente','retour à l’accueil seul quand il n’y a plus personne (phase '+Q.ph+')');
  /* une nouvelle soirée : deux joueurs, départ automatique */
  __absents.clear();Q.recoit(SUJET+Q.code+'/j/a1',{id:'a1',n:'Ana',c:1,x:[]},faux);Q.recoit(SUJET+Q.code+'/j/a2',{id:'a2',n:'Bob',c:1,x:[]},faux);ok(Q.J.get('a1').c!==Q.J.get('a2').c,'deux joueurs de même couleur demandée : couleurs différentes');
  __av(26);ok(Q.ph==='brief','départ automatique 25 s après le deuxième joueur (phase '+Q.ph+')');__av(19);ok(Q.ph==='jeu','le briefing se termine seul');coherent('nouvelle partie');
  return S});
console.log(r.join('\n'));console.log(errs.length?errs.slice(0,8):'aucune erreur');await b.close();
