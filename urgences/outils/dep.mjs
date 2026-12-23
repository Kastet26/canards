/* Banc des arrivées et des départs en cours de partie (horloge simulée, joueurs injectés, pas de vrais téléphones).
   Vérifie à chaque étape que la partie peut continuer : un chirurgien, et l'instrument réclamé sur le plateau de quelqu'un.
   Il faut le site sur 8800 et le relais local 8899. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const b=await pw.chromium.launch({args:['--no-sandbox']});const errs=[];
const p=await(await b.newContext({viewport:{width:960,height:540}})).newPage();p.on('pageerror',e=>errs.push(e.message+(e.stack||'').slice(0,400)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,400))});
await p.addInitScript(()=>{window.__banc=1;window.__pause=1;let t=10000;performance.now=()=>t;window.__absents=new Set();
  window.__av=(s,pas=.05)=>{const n=Math.round(s/pas);for(let k=0;k<n;k++){t+=pas*1000;for(const q of __ecran.J.values())if(!__absents.has(q.id))q.vu=t/1000;__ecran.image()}}});
await p.goto('http://127.0.0.1:8800/urgences/index.html?relais='+encodeURIComponent('ws://127.0.0.1:8899'));await p.waitForTimeout(1500);
const R=await p.evaluate(()=>{const Q=__ecran,G=Q.G,T=()=>performance.now()/1000,R=[],ok=(nom,c,detail='')=>R.push((c?'ok   ':'RATÉ ')+nom+(detail?' : '+detail:''));
  const cl={connected:true,recus:[],publish(t,m){this.recus.push(JSON.parse(m))}},NOMS=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé'];
  const entre=i=>Q.recoit(SUJET+Q.code+'/j/p'+i,{id:'p'+i,n:NOMS[i],c:i,a:0,b:0,x:[]},cl),J=()=>[...Q.J.values()];
  /* la partie peut-elle continuer ? */
  const sain=()=>{if(!G.chir.length)return'aucun chirurgien';for(const c of G.chir){if(!Q.J.has(c.p))return'chirurgien parti encore inscrit';if(c.etat!=='dem'&&c.etat!=='geste')continue;const id=Q.instDe(c);if(!Q.porteurs().some(q=>q.pan.includes(id)))return'instrument '+id+' sur aucun plateau'}
    for(const q of J())if(q.role==='a'&&!q.pan.length)return q.n+' assistant sans plateau';const tout=Q.porteurs().flatMap(q=>q.pan);if(new Set(tout).size!==tout.length)return'instrument en double';return''};
  const pas=(n=1)=>{for(let k=0;k<n;k++){__av(.5);for(const c of G.chir){if(c.etat!=='dem')continue;const id=Q.instDe(c),q=Q.porteurs().find(x=>x.pan.includes(id));if(q)Q.tend(q,id,T())}__av(.4);for(const c of G.chir)if(c.etat==='geste')Q.opere(Q.J.get(c.p),c.k,T());__av(.3)}};
  for(let i=0;i<4;i++)entre(i);ok('4 joueurs inscrits',Q.J.size===4);Q.garde();ok('un chirurgien à 4',G.chir.length===1);Q.demarre();__av(3);ok('départ sain',!sain(),sain());pas(2);
  /* 1. une arrivée en cours de partie */
  entre(4);__av(.5);const n5=Q.J.get('p4');ok('arrivant : assistant avec un plateau',n5&&n5.role==='a'&&n5.pan.length>0,n5&&n5.role+' '+n5.pan.length);ok('après l’arrivée',!sain(),sain());pas(2);
  /* 2. le chirurgien s'en va (téléphone muet plus de 8 s) */
  const c0=G.chir[0].p;__absents.add(c0);__av(9);ok('chirurgien parti, retiré',!Q.J.has(c0));ok('un remplaçant opère',G.chir.length===1&&G.chir[0].p!==c0,G.chir.map(c=>c.p).join());__av(2);ok('après le départ du chirurgien',!sain(),sain());pas(3);ok('on soigne encore',G.nPas>=5,'gestes '+G.nPas);
  /* 3. des assistants s'en vont, jusqu'à ce que le chirurgien reste seul */
  for(const q of J().filter(q=>q.role==='a')){__absents.add(q.id);__av(9);ok('départ de '+q.n+' ('+Q.J.size+' restants)',!sain(),sain());pas(1)}
  ok('chirurgien seul : il porte son plateau',Q.J.size===1&&Q.porteurs().length===1&&Q.porteurs()[0].role==='c'&&Q.porteurs()[0].pan.length>0);pas(2);ok('seul, on soigne encore',!sain(),sain());
  /* 4. des renforts pendant un arrêt cardiaque */
  Q.garde();Q.demarre();__av(3);pas(1);G.H=0;__av(.3);ok('arrêt cardiaque lancé',G.ev&&G.ev.type==='arret');entre(5);entre(6);__av(1);ok('renforts pendant l’arrêt',Q.J.size===3&&Q.J.get('p5').role==='a');
  for(const q of J())q.amp=.9;for(let k=0;k<120&&G.ev&&G.ev.e<2;k++)__av(.1);for(const q of J())q.amp=0;ok('défibrillateur chargé',G.ev&&G.ev.e===2,G.ev&&('étape '+G.ev.e));__av(1);for(const q of J())q.choc=.05;__av(4);ok('choc réussi',G.ev&&G.ev.ok===true);__av(5);ok('le jeu reprend',!G.ev&&Q.ph==='jeu'&&G.H>30,'cœur '+Math.round(G.H));ok('plateaux après l’arrêt',!sain(),sain());
  /* 5. on finit le patient, puis les rôles tournent */
  const avant=G.chir[0].p;for(let k=0;k<40&&Q.ph==='jeu';k++)pas(1);ok('patient sauvé',Q.ph==='bilan',Q.ph);__av(9);ok('patient suivant',Q.ph==='brief'&&G.pat===1,Q.ph+' '+G.pat);ok('le chirurgien a changé',G.chir[0].p!==avant,avant+' puis '+G.chir[0].p);ok('annonce saine',!sain(),sain());
  /* 6. tout le monde part pendant l'annonce, puis quelqu'un revient */
  for(const q of J())__absents.add(q.id);__av(9);ok('plus personne',Q.J.size===0);__absents.clear();entre(0);__av(1);ok('un retour pendant la garde : il prend le bistouri',Q.J.size===1&&Q.J.get('p0').role==='c'&&Q.J.get('p0').pan.length>0,Q.J.get('p0').role+' '+Q.J.get('p0').pan.length);__av(20);ok('la garde continue seul',Q.ph==='jeu'&&!sain(),Q.ph+' '+sain());pas(3);ok('seul après retour',G.nPas>=3,'gestes '+G.nPas);
  ok('messages envoyés aux téléphones',cl.recus.length>50&&cl.recus.every(m=>m.ph),String(cl.recus.length));return R});
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('RATÉ')).length,'raté(s) sur',R.length);console.log(errs.length?errs.slice(0,8):'aucune erreur');await b.close();
