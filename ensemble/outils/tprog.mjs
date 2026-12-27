/* La composition du programme du pilote automatique, sans navigateur : node ensemble/outils/tprog.mjs   (VOIR=1 : affiche les programmes) */
import {createRequire} from 'module';import {readFileSync} from 'fs';
const require=createRequire(import.meta.url),P=require('../pilote-prog.js'),MIN=60e3,VOIR=!!process.env.VOIR;
let rates=0,faits=0;const ok=(c,t)=>{faits++;if(!c){rates++;console.log('RATE',t)}else if(VOIR)console.log('  ok',t)};
/* le catalogue, lu comme le fait la régie : les adresses des cartes de l'accueil */
const menu=readFileSync(new URL('../../menu.html',import.meta.url),'utf8'),cat=[...menu.matchAll(/<a class="jeu"[^>]*href="([^"]+)"/g)].map(m=>({h:m[1]}));
ok(cat.length>80,'le catalogue se lit ('+cat.length+' cartes)');
for(const h in P.FICHES)ok(cat.some(c=>c.h===h),'la fiche « '+h+' » correspond à une carte de l’accueil');
const le=(j,h,m)=>new Date(2026,11,j,h,m||0,0,0).getTime();
const montre=p=>{for(const s of p.S)console.log('   '+P.hm(s.t).padStart(5)+' '+String(s.d).padStart(3)+' min  '+s.k.padEnd(8)+(s.h||s.vers||'')+(s.l?' ['+s.l+']':'')+(s.vo?' (vote)':'')+(s.e!=='prevu'?' → '+s.e+(s.rai?' '+s.rai:''):''));for(const a of p.avis)console.log('   avis : '+a)};
function verifie(nom,p,T){const S=p.S,jeux=S.filter(s=>s.k==='jeu'),fin=s=>s.t+s.d*MIN;
  if(VOIR){console.log('— '+nom);montre(p)}
  ok(S.every((s,i)=>!i||s.t>=S[i-1].t),nom+' : les créneaux sont dans l’ordre');
  ok(S[S.length-1].k==='fin'&&S[S.length-1].t===p.fin,nom+' : le programme finit à l’heure de fin');
  ok(S.every(s=>s.t>=Math.min(T,p.deb)-1&&fin(s)<=p.fin+1),nom+' : tout tient dans la soirée');
  ok(new Set(jeux.map(s=>s.h)).size===jeux.length,nom+' : aucun jeu deux fois');
  /* aucun jeu ne mord sur un autre créneau, sauf la bascule faite pendant le repas */
  let pb='';for(const a of S)for(const b of S){if(a===b||a.k==='fin'||b.k==='fin'||a.t>b.t)continue;if(fin(a)>b.t+1&&!(a.k==='repas'&&b.k==='bascule'))pb=a.k+' '+P.hm(a.t)+' / '+b.k+' '+P.hm(b.t)}
  ok(!pb,nom+' : aucun chevauchement '+pb);
  /* les jeux au sol forment un seul bloc, encadré par les bascules */
  const sol=S.filter(s=>s.k==='jeu'&&s.l==='sol'),bas=S.filter(s=>s.k==='bascule');
  if(sol.length){const a=S.indexOf(sol[0]),b=S.indexOf(sol[sol.length-1]);ok(S.slice(a,b+1).every(s=>s.k==='jeu'&&s.l==='sol'),nom+' : les jeux au sol sont d’un seul tenant');
    if(!p.R.deux){ok(bas[0]&&bas[0].vers==='sol'&&bas[0].t<sol[0].t,nom+' : le portable passe au sol avant le bloc');
      const tv=S.slice(b+1).filter(s=>(s.k==='jeu'&&s.l==='tele')||s.k==='minuit'||s.k==='oscars');ok(!tv.length||(bas[1]&&bas[1].vers==='tele'&&bas[1].t>=fin(sol[sol.length-1])-1&&bas[1].t<=tv[0].t),nom+' : il revient sur la télé avant la suite')}}
  else ok(!bas.length,nom+' : pas de bascule sans jeu au sol');
  for(const s of jeux){const f=P.fiche(s.h);ok(f&&(f.l===s.l||f.l==='deux')&&f.mn<=p.R.n&&(!f.spo||p.R.spo)&&!f.x,nom+' : « '+s.h+' » convient ('+s.l+', '+p.R.n+' invités)')}
  return p}

/* le réveillon : 20h à 2h, repas, minuit, Oscars */
const T1=le(31,18,30);let p=verifie('réveillon festif',P.compose({n:10,amb:1,spo:1},cat,T1,7),T1);
ok(p.deb===le(31,20)&&p.fin===le(32,2),'la soirée va de 20h à 2h');
ok(p.S[0].k==='arrivee'&&p.S.some(s=>s.k==='repas'&&s.t===le(31,21)&&s.d===90),'arrivée, puis repas de 21h à 22h30');
ok(p.S.some(s=>s.k==='minuit'&&s.t===le(31,23,52)),'le compte à rebours part à 23h52');
ok(p.S.some(s=>s.k==='oscars'&&s.t===le(32,1,15)),'la cérémonie est à 1h15, trois quarts d’heure avant la fin');
ok(p.S.find(s=>s.k==='bascule').t===le(31,22,20),'le portable se rebranche pendant la fin du repas');
ok(p.S.filter(s=>s.k==='jeu'&&s.t<le(31,21)).every(s=>P.fiche(s.h).o),'la soirée s’ouvre sur des jeux courts et faciles');
ok(p.S.some(s=>s.vo)&&!p.S.find(s=>s.k==='jeu').vo,'les invités votent, sauf pour le premier jeu');
ok(JSON.stringify(P.compose({n:10,amb:1,spo:1},cat,T1,7))===JSON.stringify(p),'la même graine redonne le même programme');
ok(JSON.stringify(P.compose({n:10,amb:1,spo:1},cat,T1,8).S.map(s=>s.h))!==JSON.stringify(p.S.map(s=>s.h)),'une autre graine en donne un autre');
/* les trois ambiances, avec ou sans Spotify, peu ou beaucoup d'invités */
for(const amb of[0,1,2])for(const n of[3,8,16])for(const g of[1,2,3,4,5,6]){const q=verifie('ambiance '+amb+', '+n+' invités, graine '+g,P.compose({n,amb,spo:g%2},cat,T1,g),T1);
  /* recalé avant la soirée, un programme tout juste composé ne bouge pas : ni ses heures, ni ses jeux (le branchement reste pendant le repas) */
  {const r=P.recale(JSON.parse(JSON.stringify(q)),T1,cat),vu=x=>JSON.stringify(x.S.map(s=>[s.k,s.t,s.h,s.e]));ok(vu(r)===vu(q),'ambiance '+amb+', '+n+' invités, graine '+g+' : le recalage ne touche pas un programme à l’heure')}
  ok(q.S.filter(s=>s.k==='jeu').length>=4,'ambiance '+amb+', '+n+' invités : au moins quatre jeux');
  ok(q.S.filter(s=>s.k==='jeu'&&P.fiche(s.h).gr).length<=P.AMB[amb].gr,'ambiance '+amb+' : pas trop de grands jeux')}
const e=a=>{const q=P.compose({n:10,amb:a,spo:1},cat,T1,3).S.filter(s=>s.k==='jeu'&&s.l==='tele');return q.reduce((x,s)=>x+P.fiche(s.h).e,0)/q.length};
ok(e(0)<e(2),'une soirée posée est plus calme qu’une soirée déchaînée ('+e(0).toFixed(2)+' contre '+e(2).toFixed(2)+')');
/* le bloc au sol après minuit, ou pas du tout */
p=verifie('sol après minuit',P.compose({n:10,spo:1,sol:'minuit'},cat,T1,5),T1);ok(p.S.filter(s=>s.k==='jeu'&&s.l==='sol').every(s=>s.t>le(32,0,10)),'le bloc au sol vient après minuit');
p=verifie('sans sol',P.compose({n:10,sol:'non'},cat,T1,5),T1);ok(!p.S.some(s=>s.l==='sol'||s.k==='bascule'),'sans jeux au sol : ni bloc ni bascule');
p=verifie('deux écrans',P.compose({n:10,deux:1},cat,T1,5),T1);ok(p.S.some(s=>s.l==='sol')&&!p.S.some(s=>s.k==='bascule'),'une télé et un vidéoprojecteur à part : pas de bascule');
/* une soirée courte, sans repas ni minuit */
p=verifie('apéro 18h-21h',P.compose({deb:'18:00',fin:'21:00',n:6,repas:{on:0},osc:{on:0}},cat,le(30,17),2),le(30,17));
ok(!p.S.some(s=>['repas','minuit','oscars'].includes(s.k)),'un apéro : ni repas, ni minuit, ni cérémonie');
/* le pilote lancé en cours de soirée : rien dans le passé */
const T2=le(31,22,40);p=verifie('lancé à 22h40',P.compose({n:10,spo:1},cat,T2,4),T2);ok(p.deb===le(31,20)&&p.S.every(s=>s.t>=T2-1),'lancé à 22h40 : la soirée a commencé à 20h, le programme part de maintenant');
const T3=le(32,0,40);p=verifie('lancé à 0h40',P.compose({n:10},cat,T3,4),T3);ok(p.deb===le(31,20)&&!p.S.some(s=>s.k==='minuit')&&p.S.some(s=>s.k==='oscars'),'lancé à 0h40 : plus de minuit, la cérémonie reste');
p=verifie('réglé la veille',P.compose({n:10},cat,le(30,23),4,true),le(30,23));ok(p.deb===le(31,20)&&p.S[0].k==='arrivee','préparé la veille à 23h : la soirée du lendemain, en entier');
ok(P.bornes(P.regle({}),le(30,23)).encours&&!P.bornes(P.regle({}),le(30,15)).encours,'à 23h une soirée de 20h à 2h est en cours, à 15h non');
/* des réglages abîmés ne cassent rien */
p=verifie('réglages abîmés',P.compose({deb:'25:99',fin:'',n:'beaucoup',amb:9,repas:{on:1,de:'x',a:'y'},osc:{on:1,h:'zz'},sol:'?'},cat,T1,1),T1);ok(p.R.deb==='20:00'&&p.R.n===8&&!p.R.repas.on,'des réglages abîmés reprennent les valeurs par défaut');
p=verifie('Oscars pendant minuit',P.compose({n:8,osc:{on:1,h:'23:55'}},cat,T1,1),T1);ok(p.S.find(s=>s.k==='oscars').t===le(32,0,20),'une cérémonie réglée sur minuit passe juste après');

/* ----- le retard ----- */
p=P.compose({n:10,amb:1,spo:1},cat,T1,7);const j=p.S.filter(s=>s.k==='jeu'),apres=p.S.filter(s=>s.k==='jeu'&&s.t>=le(31,22,30));
/* le premier jeu d'après le repas déborde de 25 minutes */
{const q=JSON.parse(JSON.stringify(p)),a=q.S.filter(s=>s.k==='jeu'&&s.t>=le(31,22,30)),T=a[0].t+(a[0].d+25)*MIN;for(const s of q.S)if(s.t<a[0].t)s.e='fait';a[0].e='fait';
  P.recale(q,T,cat);if(VOIR){console.log('— après 25 minutes de retard');montre(q)}
  const v=q.S.filter(s=>s.k==='jeu'&&s.e==='prevu');ok(v.every(s=>s.t>=T),'après un retard, aucun jeu n’est prévu dans le passé');
  ok(q.S.filter(s=>P.fixe(s)).every((s,i)=>s.t===p.S.filter(s=>P.fixe(s))[i].t),'les rendez-vous fixes n’ont pas bougé');
  let pb='';const S=q.S.filter(s=>s.e==='prevu'&&s.k!=='fin');for(let i=1;i<S.length;i++)if(S[i-1].t+S[i-1].d*MIN>S[i].t+1&&!(S[i-1].k==='repas'&&S[i].k==='bascule'))pb=S[i-1].k+' '+P.hm(S[i-1].t)+' / '+S[i].k+' '+P.hm(S[i].t);ok(!pb,'après un retard, aucun chevauchement '+pb);
  ok(q.S.some(s=>s.e==='saute'||s.rem),'un jeu qui ne tient plus est remplacé par un plus court ou passé')}
/* un jeu en avance ne tire pas les suivants en avant */
{const q=JSON.parse(JSON.stringify(p));for(const s of q.S)if(s.t<apres[0].t)s.e='fait';const t=q.S.filter(s=>s.k==='jeu'&&s.e==='prevu').map(s=>s.t);P.recale(q,apres[0].t-10*MIN,cat);
  ok(JSON.stringify(q.S.filter(s=>s.k==='jeu'&&s.e==='prevu').map(s=>s.t))===JSON.stringify(t),'en avance, le programme garde ses heures')}
/* d'autres jeux pour un créneau */
{const s=apres[1]||apres[0],L=P.autres(p,s,cat,2);ok(L.length===2&&L.every(h=>!j.some(x=>x.h===h))&&L.every(h=>{const f=P.fiche(h);return f.l===s.l||f.l==='deux'}),'deux autres jeux pour le vote, du même lieu et pas déjà au programme : '+L.join(', '));
  ok(P.autres(p,s,cat).length>5,'la liste complète pour « Autre jeu »')}
/* un jeu que l'hôte a choisi lui-même, trop long pour son créneau : le recalage le garde, c'est la suite qui s'arrange */
{const q=JSON.parse(JSON.stringify(p)),a=q.S.filter(s=>s.k==='jeu'&&s.l==='tele'&&s.t>=le(31,22,30)),s=a[0],long=Object.keys(P.FICHES).map(P.fiche).find(f=>f.l==='tele'&&f.d>=25&&!q.S.some(x=>x.h===f.h));
  s.h=long.h;s.d=long.d;s.choisi=1;P.recale(q,q.deb-MIN,cat);ok(s.e==='prevu'&&s.h===long.h,'un jeu choisi par l’hôte n’est ni remplacé ni passé ('+long.h+', '+long.d+' min)');
  const i=q.S.indexOf(s),n=q.S.slice(i+1).find(x=>x.e==='prevu'&&x.k==='jeu');ok(!n||n.t>=s.t+s.d*MIN,'et le jeu suivant attend qu’il soit fini')}
console.log(rates?rates+' contrôle(s) raté(s) sur '+faits:'tout va bien, '+faits+' contrôles');process.exit(rates?1:0);
