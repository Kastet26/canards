/* Banc des règles de « La scène de crime », sans téléphone : de faux enquêteurs parlent directement à l'écran.
   On vérifie la répartition des outils et des fichiers de 1 à 12 joueurs, les arrivées et les départs, les refus (mauvais outil, trop loin),
   les coups de pouce du légiste, la fin au chrono, le vote sans voix, l'égalité, et l'enchaînement de deux affaires.
   Il faut le site sur 8800 et un relais MQTT local sur 8899. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const REL='ws://127.0.0.1:8899',b=await pw.chromium.launch({args:['--no-sandbox']}),errs=[];
const p=await(await b.newContext({viewport:{width:960,height:540}})).newPage();p.on('pageerror',e=>errs.push('page : '+e.message+(e.stack||'').slice(0,300)));
await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
await p.goto('http://127.0.0.1:8800/crime/index.html?relais='+encodeURIComponent(REL));await p.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0&&__ecran.nImg>0);
const R=await p.evaluate(()=>{const M=__ecran,C=M.C,T=C.TYPES,G=M.G,out=[],bad=[];let na=1,n0=0;try{
  const ok=(c,t)=>{out.push((c?'ok    ':'FAUX  ')+t);if(!c)bad.push(t)},env=(i,x={})=>M.recoit(SUJET+M.code+'/j/k'+i,{id:'k'+i,n:'J'+i,c:i%12,...x},null),g=(...a)=>[[na++,...a]];
  const tous=n=>{for(let i=0;i<n;i++)env(i)},P=()=>M.presents(),pl=i=>M.J.get('k'+i),de=o=>P().find(q=>q.ou.includes(o)),num=q=>+q.id.slice(1);
  const invariants=t=>{const L=P(),o=C.ORDRE.every(k=>L.some(q=>q.ou.includes(k))),r=C.REGISTRES.every(k=>L.some(q=>q.rg.includes(k))),v=L.every(q=>q.ou.length&&q.rg.length&&q.ou.includes(q.o)),nb=L.map(q=>q.ou.length),e=Math.max(...nb)-Math.min(...nb)<=1,d=L.every(q=>new Set(q.ou).size===q.ou.length&&new Set(q.rg).size===q.rg.length);
    ok(o&&r&&v&&e&&d,t+' : '+L.length+' joueurs, outils '+nb.join('')+', fichiers '+L.map(q=>q.rg.length).join(''))};
  const raz=()=>{for(const q of [...M.J.values()])M.J.delete(q.id);M.accueil();G.rejoue=false};
  /* 1 : la répartition, de 1 à 12 */
  for(let n=1;n<=12;n++){raz();tous(n);M.lance();invariants('répartition')}
  /* 2 : départ puis arrivée en cours de fouille */
  raz();tous(5);M.lance();M.fouille();const avant=P().map(q=>q.id+':'+q.ou.join());pl(4).vu-=60;pl(3).vu-=60;M.tick();invariants('deux départs');
  ok(P().every(q=>avant.find(a=>a.startsWith(q.id+':')).split(':')[1].split(',').every(o=>q.ou.includes(o))),'ceux qui restent gardent leurs outils');
  tous(3);env(7);M.tick();invariants('une arrivée');ok(pl(7).ou.length>0,'le nouveau a un outil : '+pl(7).ou.join());
  /* 3 : les refus */
  const A=G.A,q0=A.pistes[0],ch=T[q0.type].ch,an=T[q0.type].an,autre=C.ORDRE.find(k=>k!==ch&&OUTILSch(k)),chercheur=de(ch);
  function OUTILSch(k){return C.OUTILS[k].cherche}
  const mauvais=P().find(q=>!q.ou.includes(ch));if(mauvais){env(num(mauvais),{px:q0.x,py:q0.y,x:g('F',q0.i)});ok(q0.e===0,'trouver sans le bon outil : refusé')}
  env(num(chercheur),{px:q0.x+1.5,py:q0.y,o:ch,x:g('F',q0.i)});ok(q0.e===0,'trouver de trop loin : refusé');
  const labo=de(an);env(num(labo),{px:q0.x,py:q0.y,o:an,x:g('A',q0.i)});ok(q0.e===0,'analyser avant d’avoir trouvé : refusé');
  env(num(chercheur),{px:q0.x+.1,py:q0.y,o:ch,x:g('F',q0.i)});ok(q0.e===1&&q0.n===1,'trouver sur place : accepté, cavalier n° 1');
  env(num(chercheur),{px:q0.x+.1,py:q0.y,o:ch,x:[[na-1,'F',q0.i]]});ok(G.nMarq===1,'geste répété : compté une seule fois');
  const pasLabo=P().find(q=>!q.ou.includes(an));if(pasLabo){env(num(pasLabo),{px:q0.x,py:q0.y,x:g('A',q0.i)});ok(q0.e===1,'analyser sans le bon outil : refusé')}
  env(num(labo),{px:q0.x,py:q0.y,o:an,x:g('A',q0.i)});ok(q0.e===2,'analyser sur place : accepté');
  /* 4 : les coups de pouce du légiste */
  G.msgs.length=0;G.msg=null;M.avance(56);M.tick();const m1=(G.msgs[0]||G.msg||{}).x||'';ok(/légiste/.test(m1),'premier coup de pouce : '+m1);
  G.msgs.length=0;G.msg=null;M.avance(41);M.tick();ok(!!G.zone,'deuxième coup de pouce : la zone est montrée');
  /* une piste trouvée qui attend son analyse depuis longtemps est rappelée */
  const q1=A.pistes[1],c1=de(T[q1.type].ch);env(num(c1),{px:q1.x,py:q1.y,o:T[q1.type].ch,x:g('F',q1.i)});G.msgs.length=0;G.msg=null;M.avance(56);tous(3);env(7);M.tick();const m2=(G.msgs[0]||G.msg||{}).x||'';ok(/attend toujours/.test(m2),'rappel d’une analyse en attente : '+m2);
  /* 5 : une fausse alerte ne compte qu'une fois */
  const il=C.LEURRES.findIndex(l=>l.o===T[q1.type].ch&&l.t);env(num(c1),{x:g('L',il)});env(num(c1),{x:g('L',il)});ok(G.vus.size===1&&c1.le===1,'fausse alerte comptée une fois');
  /* 6 : tout analysé raccourcit le chrono */
  for(const q of A.pistes){if(q.e===0){const f=de(T[q.type].ch);env(num(f),{px:q.x,py:q.y,o:T[q.type].ch,x:g('F',q.i)})}if(q.e===1){const l=de(T[q.type].an);env(num(l),{px:q.x,py:q.y,o:T[q.type].an,x:g('A',q.i)})}}
  ok(A.pistes.every(q=>q.e===2)&&G.fin-performance.now()/1000<=75.5,'tout est analysé : il reste au plus 75 s');
  ok(JSON.stringify(C.restants(A,A.pistes))===JSON.stringify([A.coupable]),'les six faits ne laissent que le coupable');
  /* 7 : la demande d'accusation (60 % des présents) */
  const n=P().length;env(0,{x:g('Q',1)});M.tick();ok(M.ph==='fouille','une seule demande sur '+n+' : on continue');env(1,{x:g('Q',1)});env(2,{x:g('Q',1)});M.tick();ok(M.ph==='vote','assez de demandes : on vote');
  /* 8 : égalité de voix, le premier nom atteint l'emporte */
  const a=(A.coupable+2)%6,bb=(A.coupable+3)%6;env(0,{x:g('V',a)});M.avance(1);env(1,{x:g('V',bb)});M.avance(1);env(2,{x:g('V',bb)});M.avance(1);env(7,{x:g('V',a)});M.avance(2);tous(3);env(7);M.tick();
  ok(M.ph==='verdict'&&G.accuse===bb,'égalité 2-2 : accusé = le premier à avoir eu ses deux voix ('+G.accuse+' attendu '+bb+')');ok(G.stats.ok===false,'un innocent accusé : erreur judiciaire, gage « '+G.gage.slice(0,40)+'… »');
  /* 9 : le verdict se déroule seul jusqu'à l'accueil, puis une nouvelle affaire part */
  let tours=0;while(M.ph==='verdict'&&tours++<40){M.avance(31);tous(3);env(7);M.tick()}ok(M.ph==='attente'&&G.rejoue,'retour à l’accueil après le bilan ('+tours+' étapes)');
  const anc=A;tous(3);env(7);M.tick();M.avance(31);tous(3);env(7);M.tick();ok(M.ph==='brief'&&G.A!==anc&&G.A.pistes.every(q=>q.e===0),'nouvelle affaire lancée seule');
  /* 10 : le chrono à zéro, personne ne vote */
  M.fouille();M.avance(G.dur+1);tous(3);env(7);M.tick();ok(M.ph==='vote'&&G.raison==='temps','chrono écoulé : on vote');M.avance(46);tous(3);env(7);M.tick();ok(M.ph==='verdict'&&G.accuse===-1&&!G.stats.ok,'personne ne vote : perdu, sans accusé');M.image();
  /* 11 : seul, un appui suffit pour accuser ; tout le monde s'en va : retour à l'accueil */
  raz();tous(1);M.lance();M.fouille();ok(P()[0].ou.length===6&&P()[0].rg.length===5,'seul : les six outils et les cinq fichiers');env(0,{x:g('Q',1)});M.tick();ok(M.ph==='vote','seul : une demande suffit');
  for(const q of M.J.values())q.vu-=200;M.tick();M.avance(0);G.vide=performance.now()/1000-61;M.tick();ok(M.ph==='attente','plus personne : retour à l’accueil');
  /* 12 : treize téléphones : le treizième attend */
  raz();tous(13);ok(M.J.size===12,'douze enquêteurs au plus');
  M.image()}catch(e){out.push('EXCEPTION '+e.message+' '+(e.stack||'').split('\n')[1]);bad.push('exception : '+e.message)}return{out,bad}});
console.log(R.out.join('\n'));if(R.bad.length)errs.push(...R.bad);console.log(errs.length?'\nERREURS\n'+errs.join('\n'):'\naucune erreur');await b.close();process.exit(errs.length?1:0);
