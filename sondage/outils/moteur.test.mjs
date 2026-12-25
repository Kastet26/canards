/* Contrôles du dépouillement et des questions : node outils/moteur.test.mjs
   - chaque libellé et chaque synonyme d'une question retombe bien sur sa propre réponse ;
   - des façons de répondre vues en vrai (articles, pluriels, fautes de frappe, phrases) sont rangées comme attendu ;
   - le tableau et le jugement des propositions suivent les règles. */
import{createRequire}from'module';const require=createRequire(import.meta.url);
const M=require('../moteur.js'),{SONDAGES,ECLAIRS,GAGES}=require('../questions.js');
let ok=0,ko=0;const vrai=(c,m)=>{if(c)ok++;else{ko++;console.log('✗',m)}};
/* 1. les questions */
for(const Q of[...SONDAGES,...ECLAIRS]){const P=M.prepare(Q);vrai(P.length>=4,'trop peu de réponses : '+Q.q);
  for(const a of P)for(const e of a.E){const k=M.attendue(Q,e);vrai(k===a.i,`${Q.q} : « ${e.join(' ')} » (${a.lab}) est pris par « ${P[k]?.lab} »`)}
  for(const a of P)vrai(a.lab.length<=30,'libellé trop long : '+a.lab)}
vrai(new Set(SONDAGES.map(q=>q.q)).size===SONDAGES.length,'question en double');vrai(GAGES.length>=12,'gages');
/* 2. façons de répondre */
const q=t=>SONDAGES.find(x=>x.q.includes(t)),lab=(Q,t)=>{const k=M.attendue(Q,M.norme(t));return k<0?null:M.prepare(Q)[k].lab};
const perd=q('perd tout le temps'),frigo=q('frigo'),dej=q('petit-déjeuner'),volant=q('volant'),nuit=q('lever la nuit');
for(const[Q,t,v]of[[perd,'mes clés','Les clés'],[perd,'Les CLEFS de voiture','Les clés'],[perd,'mon tel','Le téléphone'],[perd,'téléphonne','Le téléphone'],[perd,'la zappette','La télécommande'],[perd,'une chaussette !','Une chaussette'],[perd,'ma dignité',null],
  [frigo,'des oeufs','Des œufs'],[frigo,'Œuf','Des œufs'],[frigo,'une bonne bière','Une bière'],[frigo,'du fromage rapé','Du fromage'],[frigo,'yahourt','Des yaourts'],
  [dej,'pâte à tartiner','De la confiture'],[dej,'un pain au chocolat','Un croissant'],[dej,'du pain','Des tartines'],[dej,'cafe','Un café'],
  [volant,'ceux qui ne mettent pas le clignotant','Pas de clignotant'],[volant,'les embouteillages','Les bouchons'],[nuit,'envie de faire pipi','Aller aux toilettes'],[nuit,'j’ai soif','Boire']])
  vrai(lab(Q,t)===v,`« ${t} » → ${lab(Q,t)} (attendu : ${v})`);
/* 3. rangement, tableau, jugement */
const S=[{id:'a',rep:['Clés','téléphone','ma dignité']},{id:'b',rep:['le portable','clefs','Dignité']},{id:'c',rep:['les cles','stylo','la télécommande']},{id:'d',rep:['Mon stylo','mes clés','mes clés']},{id:'e',rep:['patience','','lunettes']}];
const B=M.range(perd,S),par=l=>B.find(b=>b.lab===l);
vrai(par('Les clés').qui.length===4,'clés : 4 sondés, pas 5 (une réponse en double ne compte qu’une fois)');vrai(par('Le téléphone').qui.join()==='a,b','téléphone');vrai(par('Un stylo').qui.length===2,'stylo');
const dig=B.find(b=>b.att<0&&/ignit/.test(b.lab));vrai(dig&&dig.qui.length===2,'réponse libre regroupée : dignité');vrai(B.find(b=>b.lab==='Patience'),'réponse libre seule');
const T=M.tableau(B,{hasard:()=>.1});vrai(T[0].lab==='Les clés'&&T.length===4,'tableau : '+T.map(b=>b.lab+' '+b.qui.length));vrai(T.every(b=>b.qui.length>=2),'que des réponses partagées');
const T2=M.tableau(M.range(perd,S.slice(0,3)),{hasard:()=>.1});vrai(T2.length===4&&T2.filter(b=>b.qui.length===1).length===1,'tableau complété par une réponse seule');
vrai(M.juge(perd,B,'la dignité').b===dig,'proposition : réponse libre');vrai(M.juge(perd,B,'cléfs').b===par('Les clés'),'proposition avec faute');
vrai(M.juge(perd,B,'un briquet').b===null&&M.juge(perd,B,'un briquet').att>=0,'réponse attendue que personne n’a donnée');vrai(M.juge(perd,B,'la tour Eiffel').b===null,'inconnue');vrai(M.juge(perd,B,'   ').b===null,'vide');
const P=M.public(perd,5,3,Math.random);vrai(P.length===5&&P.every(s=>s.rep.length===3&&new Set(s.rep).size===3),'public de la régie');
vrai(M.range(perd,P).every(b=>b.att>=0),'le public ne donne que des réponses attendues');
console.log(ko?`${ko} contrôle(s) en échec sur ${ok+ko}`:`${ok} contrôles passés (${SONDAGES.length} questions, ${ECLAIRS.length} questions éclair)`);process.exit(ko?1:0);
