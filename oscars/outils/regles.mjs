/* Contrôle des règles des Oscars, sans navigateur : node outils/regles.mjs
   L'horloge est avancée à la main ; le hasard est fixé. */
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {cree}=require('../moteur.js');
let T=Date.parse('2026-12-24T20:00:00'),g=1;const alea=()=>(g=(g*16807)%2147483647)/2147483647;
let boite=null,n=0,rate=0;const ok=(c,t)=>{n++;if(!c){rate++;console.log('  RATÉ :',t)}};
const neuf=(reg)=>{boite=null;return cree({now:()=>T,alea,lis:()=>boite,ecris:s=>boite=JSON.parse(JSON.stringify(s)),reglages:reg})};
const tel=(M,n,c=0)=>M.bonjour({id:'t'+n.toLowerCase().padEnd(7,'0'),n,c}).id;

// --- édition, ouverture progressive
let M=neuf();ok(M.S.cats.length===9,'neuf catégories');ok(M.S.cats.filter(c=>c.o).length===3,'trois ouvertes au départ');
T+=8*60e3+1000;M.tick();ok(M.S.cats.filter(c=>c.o).length===4,'une de plus après huit minutes');
M=neuf({heure:'21:00'});T=Date.parse('2026-12-24T20:00:00');M.nouvelle();ok(Math.abs(M.S.proch-T-(40*60e3/6))<2000,'avec une heure : tout est ouvert vingt minutes avant');
// --- les gens
M=neuf();const A=tel(M,'Alice'),B=tel(M,'Bob'),C=tel(M,'Chloé'),D=tel(M,'Dan');ok(M.S.gens.length===4,'quatre invités');
ok(M.ajoute('Mamie',A).ok,'ajout sans téléphone');ok(M.ajoute('mamie',A).err==='double','pas deux fois le même prénom');ok(M.ajoute('  ',A).err==='vide','prénom vide refusé');
const mamie=M.S.gens.find(x=>x.n==='Mamie').id,k1=M.S.cats[0].k,k2=M.S.cats[1].k,k3=M.S.cats[2].k,kf=M.S.cats[5].k;
// --- les voix
ok(M.vote(A,k1,A).err==='soi','pas de voix pour soi');ok(M.vote(A,kf,B).err==='ferme','catégorie pas encore ouverte');ok(M.vote('inconnu0',k1,B).err==='inconnu','votant inconnu');ok(M.vote(mamie,k1,B).err==='inconnu','sans téléphone, pas de voix');
ok(M.vote(A,k1,B).ok&&M.bulletin(A)[k1]===B,'voix donnée');ok(M.vote(A,k1,C).ok&&M.bulletin(A)[k1]===C,'voix changée');ok(M.compte(k1).get(C)===1&&!M.compte(k1).get(B),'une seule voix par catégorie');
M.vote(A,k1,C);ok(!M.bulletin(A)[k1],'retoucher le même nom retire la voix');
ok(M.tension(k1)==='vide','tension : vide');M.vote(A,k1,mamie);ok(M.tension(k1)==='un','tension : un nom');M.vote(B,k1,C);ok(M.tension(k1)==='egal','tension : égalité');M.vote(D,k1,mamie);ok(M.tension(k1)==='serre','tension : une voix');
// un téléphone prend la place d'un prénom ajouté à la main
const m2=M.bonjour({id:'tmamie000',n:'MAMIE',c:3});ok(m2.id==='tmamie000'&&!m2.m&&M.compte(k1).get('tmamie000')===2,'le téléphone reprend le prénom et ses voix');ok(M.S.gens.length===5,'pas de doublon');
const E='tmamie000';
// la vue ne montre jamais les scores
const v=JSON.stringify(M.vue());ok(!v.includes(A)&&!v.includes(E),'la vue publique ne nomme personne avant la cérémonie');
// --- propositions
ok(M.propose({id:A},'ab').err==='vide','titre trop court');ok(M.propose({id:A},'Meilleur ronfleur du canapé','Entendu depuis la cuisine').ok,'catégorie proposée');ok(M.propose({id:A},'meilleur RONFLEUR du canapé').err==='double','pas deux fois');
ok(M.propose({id:A},'Deuxième idée').ok&&M.propose({id:A},'Troisième idée').err==='trop','deux propositions par invité');
const kp=M.S.cats.find(c=>c.par===A).k;ok(M.S.cats.find(c=>c.k===kp).o>0&&M.vote(B,kp,A).ok,'elle est ouverte tout de suite');
M.REG.prop=0;ok(M.propose({id:B},'Encore une').err==='non','propositions fermées par le réglage');M.REG.prop=1;
// --- persistance
const M2=cree({now:()=>T,alea,lis:()=>boite,ecris:s=>boite=s});ok(M2.S.gens.length===5&&M2.compte(k1).get(E)===2,'tout revient après une page rechargée');
// --- cérémonie : gagnant net, égalité départagée, égalité partagée, grand prix
M.vote(C,k1,E);                       // k1 : Mamie 3, Chloé 1
M.vote(A,k2,B);M.vote(C,k2,D);        // k2 : Bob 1, Dan 1  -> égalité
M.vote(A,k3,D);M.vote(B,k3,D);M.vote(C,k3,D);M.vote(E,k3,B); // k3 : Dan 3, Bob 1
ok(M.appel().ok&&M.S.ph==='appel','appel lancé');ok(M.vote(D,k2,A).ok,'on vote encore pendant l’appel');M.vote(D,k2,A);ok(M.annule().ok&&M.S.ph==='votes','appel annulé');
M.appel(30);T+=31e3;M.tick();ok(M.S.ph==='ceremonie','la cérémonie démarre à la fin de l’appel');ok(M.vote(A,k1,B).err==='ferme','les urnes sont fermées');
const P=M.S.cer.prix;ok(P.length===5&&P[P.length-1].gp,'quatre catégories votées et le Grand Prix');ok(P.every((x,i)=>!i||x.gp||x.tot>=P[i-1].tot),'de la moins votée à la plus votée');
ok(new Set(P.map(x=>x.dis[0])).size===P.length,'un discours différent par prix');
const etapes=[];let garde=0;const va=()=>{T+=M.S.cer.d+50;M.tick()};
while(M.S.ph==='ceremonie'&&garde++<200){const c=M.S.cer,x=c.prix[c.i];etapes.push(c.e);const vu=M.vue().cer;
  if(c.e==='titre')ok(!vu.p.nom&&!vu.p.g,'au titre, ni nommés ni lauréat dans la vue');
  if(c.e==='nommes'||c.e==='enveloppe')ok(vu.p.nom&&!vu.p.g,'avant l’enveloppe ouverte, pas de lauréat dans la vue');
  if(c.e==='depart'&&x.k===k2){ok(M.departage(B,B).err==='soi','départage : pas pour soi');M.departage(A,D);M.departage(E,D);M.departage(C,B);ok(M.vue().cer.p.nd===3,'trois voix de départage')}
  if(c.e==='gagnant'&&x.k===k2)ok(x.g.join()===D&&x.dp===1,'la salle a départagé');
  if(c.e==='gagnant'&&x.k===k1)ok(x.g.join()===E,'gagnant net');
  if(c.e==='gagnant'&&x.k===kp)ok(x.g.join()===A,'catégorie proposée récompensée');
  if(c.e==='gagnant'&&x.gp)ok(x.g.join()===D,'Grand Prix : le plus de voix en tout');
  if(c.e==='final')ok(vu.pal.length===5,'palmarès complet au final');
  va()}
ok(etapes[0]==='ouverture'&&etapes.at(-1)==='final','de l’ouverture au final');ok(etapes.filter(e=>e==='egalite').length===1&&etapes.filter(e=>e==='discours').length===5,'une égalité, cinq discours');
ok(M.S.ph==='palmares'&&M.S.pal.length===5&&M.vue().pal[4][3]===1,'palmarès gardé');
// égalité sans départage : statuette partagée ; plus de trois ex æquo : le sort
M=neuf({disc:0});const G=['Ana','Ben','Cy','Dov','Eve','Fay'].map(n=>tel(M,n));const q=M.S.cats[0].k;M.vote(G[0],q,G[1]);M.vote(G[1],q,G[0]);
M.lance();ok(M.S.cer.prix.length===1,'une seule catégorie votée : pas de Grand Prix');garde=0;const e2=[];while(M.S.ph==='ceremonie'&&garde++<50){e2.push(M.S.cer.e);va()}
ok(!e2.includes('discours'),'sans discours si le réglage le dit');ok(M.S.pal[0].g.length===2,'égalité jamais départagée : deux lauréats');
M=neuf();const H=['Ana','Ben','Cy','Dov','Eve','Fay'].map(n=>tel(M,n));const q2=M.S.cats[0].k;H.forEach((h,i)=>M.vote(h,q2,H[(i+1)%6]));M.lance();garde=0;while(M.S.ph==='ceremonie'&&garde++<50)va();
ok(M.S.pal[0].g.length===1,'six ex æquo : le sort en garde un');
// flèches
M=neuf();const I=['Ana','Ben','Cy'].map(n=>tel(M,n));M.vote(I[0],M.S.cats[0].k,I[1]);M.vote(I[1],M.S.cats[1].k,I[2]);M.lance();M.suite();M.suite();ok(M.S.cer.e==='nommes','→ passe à l’étape suivante');M.retour();ok(M.S.cer.e==='titre','← revient au titre');
M.suite();M.suite();M.suite();M.suite();M.suite();ok(M.S.cer.i===1&&M.S.cer.e==='titre','catégorie suivante');M.retour();ok(M.S.cer.i===0,'← depuis un titre : catégorie d’avant');
// rien à récompenser
M=neuf();ok(M.appel().err==='vide'&&M.lance().err==='vide','pas de cérémonie sans vote');
// cérémonie à heure fixe
T=Date.parse('2026-12-24T20:00:00');M=neuf({heure:'20:30'});const J=['Ana','Ben'].map(n=>tel(M,n));M.vote(J[0],M.S.cats[0].k,J[1]);T=Date.parse('2026-12-24T20:28:05');M.tick();ok(M.S.ph==='appel'&&Math.abs(M.vue().ta-115)<3,'appel deux minutes avant l’heure');T=Date.parse('2026-12-24T20:30:01');M.tick();ok(M.S.ph==='ceremonie','cérémonie à l’heure');
// ← pendant l'ouverture : on rouvre les urnes, les voix restent
M=neuf();{const I=['Ana','Ben','Cy'].map(n=>tel(M,n));M.vote(I[0],M.S.cats[0].k,I[1]);M.lance();ok(M.S.ph==='ceremonie'&&M.retour()&&M.S.ph==='votes'&&M.compte(M.S.cats[0].k).size===1,'← pendant l’ouverture rouvre les urnes');ok(M.vote(I[2],M.S.cats[0].k,I[1]).ok&&M.lance().ok,'on revote puis on relance')}
// retirer
M=neuf();const K=['Ana','Ben','Cy'].map(n=>tel(M,n));M.vote(K[0],M.S.cats[0].k,K[1]);ok(M.retireGens(K[1]).ok&&!M.compte(M.S.cats[0].k).size,'retirer quelqu’un retire ses voix');ok(M.retireCat(M.S.cats[0].k).ok&&M.S.cats.length===8,'retirer une catégorie');
// lendemain
T+=21*3600e3;M.tick();ok(M.S.ph==='votes'&&!Object.keys(M.S.votes).length&&M.S.gens.length===2,'nouvelle édition le lendemain, les invités restent');
console.log(rate?rate+' contrôle(s) raté(s) sur '+n:n+' contrôles, tout est bon');process.exit(rate?1:0);
