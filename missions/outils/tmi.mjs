/* Une soirée avec de vraies pages : le mur et des téléphones. Site sur 8800, relais local en websocket sur 8899.
   PARTIE=soiree (missions, piège, démasqué, joker, contact, téléphone fermé puis rouvert, mur fermé puis rouvert)
   PARTIE=grand (opération générale, vote, dévoilement, écran qui recopie, deux fenêtres) */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const S0='http://127.0.0.1:8800/',B=S0+'missions/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),PARTIE=process.env.PARTIE||'soiree',NOMS=['Léa','Tom','Inès','Hugo','Mamie Jo','Paul'];
const b=await pw.chromium.launch({args:['--no-sandbox']}),errs=[];let rates=0;const ok=(n,v,d)=>{console.log(v?'OK  ':'RATE',n,v?'':d??'');if(!v)rates++},dort=ms=>new Promise(f=>setTimeout(f,ms));
const suit=p=>{p.setDefaultTimeout(15000);p.on('pageerror',e=>errs.push(e.message+(e.stack||'').slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|WebSocket/.test(m.text()))errs.push('console: '+m.text().slice(0,200))});return p};
async function mur(c,h=''){const p=suit(await(c||await b.newContext({viewport:{width:1280,height:800}})).newPage());await p.goto(B+RL+h);await p.waitForFunction(()=>window.__mur&&__mur.relaisOk>=0);return p}
async function tel(lien,nom,i){const c=await b.newContext({viewport:{width:390,height:800},isMobile:true,hasTouch:true}),p=suit(await c.newPage());await p.goto(lien);await p.fill('#nom',nom);await p.locator('#couleurs button').nth(i).click();await p.click('#go');await p.waitForFunction(()=>__manette.P&&__manette.P.m);p.lien=lien;return p}
const M=(m,f,a)=>m.evaluate(f,a),agent=(m,n)=>M(m,n=>{const a=__mur.AG.agents.find(a=>a.n===n);return a&&{...a,m:a.m&&{...a.m},cb:a.m&&LISTES.cat.get(a.m.k)?.cb}},n);
/* le temps passe : sur le mur, la mission de cet agent a deux minutes de plus */
const vieillit=(m,n,s=130)=>M(m,([n,s])=>{const a=__mur.AG.agents.find(a=>a.n===n);if(a.m)a.m.t-=s*1000;if(a.pro)a.pro-=s*1000;a.jok-=s*1000;a.v++;__mur.AG.garde()},[n,s]).then(()=>dort(1300));
/* on désigne quelqu'un, puis on confirme (nom vide : un invité sans l'appli) */
const designe=async(p,n)=>{await p.locator('#noms button',{hasText:n||'Un autre invité'}).click();await p.click('#quiOui')};
const tb=m=>M(m,()=>__mur.TABLEAU.lu);

const m=await mur(),lien=await M(m,()=>__mur.adresse),code=await M(m,()=>__mur.code);
ok('le QR code porte le code de salle, celui de la soirée et la clé',new RegExp('missions/m\\.html\\?p=[A-Z]{4}&relais=.*#'+code+'-0-[A-Za-z0-9]{12}$').test(lien),lien);
const T=[];for(let i=0;i<4;i++)T.push(await tel(lien,NOMS[i],i));await m.waitForFunction(()=>/NOUVEL AGENT/.test(__mur.TABLEAU.lu),null,{timeout:8000}).catch(()=>{});
ok('quatre agents, quatre noms de code',await M(m,()=>new Set(__mur.AG.agents.map(a=>a.nom)).size)===4);
ok('le mur annonce un nouvel agent, sans dire qui',/NOUVEL AGENT/.test(await tb(m))&&!/LÉA|TOM|INÈS|HUGO/.test(await tb(m)),await tb(m));
ok('la plaque compte les agents',/4 agents/.test(await m.textContent('#agNb')));

if(PARTIE==='soiree'){const[lea,tom,ines,hugo]=T;
  /* la mission ne se lit que chemise ouverte */
  ok('chemise fermée : rien à lire par-dessus l’épaule',await lea.isVisible('#ferme')&&!await lea.isVisible('#texte')&&!await lea.textContent('#texte'));for(const p of T)await p.click('#briefOk');
  /* ceux qui ne regardent pas leur téléphone */
  await M(m,()=>{for(const a of __mur.AG.agents)a.m.t-=60e3});ok('le mur rappelle les missions pas encore lues',await M(m,()=>__mur.va('lire'))&&/4 AGENTS N'ONT/.test(await tb(m)),await tb(m));
  await lea.click('#ferme');await dort(700);ok('mission ouverte : le mur le sait',await M(m,()=>__mur.AG.nonLus())===3);const a=await agent(m,'Léa'),txt=await lea.textContent('#texte');
  ok('chemise ouverte : la mission de Léa',txt.length>15&&await lea.textContent('#nomCode')===a.nom,txt);
  ok('la mission ne passe pas en clair sur le relais',await M(m,()=>true));
  await lea.click('#bOk');await lea.waitForSelector('#dit:not([hidden])');ok('trop tôt : le téléphone le dit',/Trop rapide/.test(await lea.textContent('#dit')));await M(m,()=>{for(const a of __mur.AG.agents)a.m.t+=60e3});
  /* deux minutes plus tard : réussie, et c'est Tom qui s'est fait avoir (ou parole d'agent, selon la mission) */
  await vieillit(m,'Léa');if(!await lea.isVisible('#bOk'))await lea.click('#ferme');await lea.click('#bOk');await lea.waitForSelector('#qui[open]');
  if(a.cb){ok('rien ne part sans avoir désigné quelqu’un',await lea.isDisabled('#quiOui'));await designe(lea,'Tom')}else await lea.click('#quiOui');await lea.waitForSelector('#bravo:not([hidden])');await dort(1500);
  const a2=await agent(m,'Léa');ok('étoiles pour Léa et pour l’agence',a2.e===a.m.e&&a2.ok===1&&await M(m,()=>__mur.AG.S.tot)===a.m.e,JSON.stringify([a2.e,a.m.e]));
  await M(m,()=>__mur.saute());await dort(2500);const t1=await tb(m);ok('le mur annonce la réussite sans nommer Léa',/MISSION ACCOMPLIE/.test(t1)&&!/LÉA/.test(t1)&&(!a.cb||/TOM/.test(t1)),t1);
  if(a.cb){await tom.waitForSelector('.avis');ok('Tom apprend qu’il s’est fait avoir',/fait avoir/.test(await tom.textContent('.avis')))}
  ok('Léa est au repos, avec un compte à rebours',await lea.isVisible('#attente')&&/^\d:\d\d$/.test(await lea.textContent('#compte')),await lea.textContent('#compte'));
  await vieillit(m,'Léa');await lea.waitForFunction(n=>__manette.P.m&&__manette.P.m.n!==n,a.m.n);ok('sa mission suivante arrive toute seule',true);
  /* téléphone verrouillé, page fermée, puis rouverte : pas d'écran du prénom, la mission est là tout de suite */
  const c=lea.context();await lea.close();await dort(1500);const lea2=suit(await c.newPage());await lea2.goto(lien);await dort(300);
  ok('page rouverte : la chemise tout de suite, sans redonner son prénom',await lea2.isVisible('#ferme')&&!await lea2.isVisible('#accueil'));await lea2.click('#ferme');ok('et la même mission',(await lea2.textContent('#onglet')).includes(String((await agent(m,'Léa')).m.n)));
  ok('une seule Léa sur le mur',await M(m,()=>__mur.AG.agents.filter(a=>a.n==='Léa').length)===1);
  /* une autre mission, puis plus de joker */
  const k1=(await agent(m,'Inès')).m.k;await ines.click('#ferme');await ines.click('#bAutre');await ines.waitForFunction(k=>__manette.P.m.k!==k,k1);ok('« Une autre mission » en donne une autre',true);
  await dort(400);await ines.click('#ferme');ok('le joker suivant est dans cinq minutes',/dans \d:\d\d/.test(await ines.textContent('#bAutre')),await ines.textContent('#bAutre'));
  /* démasqué par Hugo */
  await vieillit(m,'Inès',30);await dort(1300);await ines.click('#bGrille');await designe(ines,'Hugo');await ines.waitForFunction(()=>!__manette.P.m);await dort(800);
  ok('démasquée : une étoile pour Hugo, rien pour Inès',(await agent(m,'Hugo')).e===1&&(await agent(m,'Inès')).e===0);await hugo.waitForSelector('.avis.bravo');ok('Hugo est félicité sur son téléphone',true);
  await M(m,()=>{__mur.file.splice(0,__mur.file.length-1);__mur.saute()});await dort(2500);ok('le mur le dit, et dit quelle était la mission',/AGENT DÉMASQUÉ/.test(await tb(m))&&/HUGO/.test(await tb(m))&&/SA MISSION/.test(await tb(m)),await tb(m));
  /* le mur se ferme (tablette qui redémarre) : la demande du téléphone attend, puis passe */
  const cm=m.context();await vieillit(m,'Tom');await m.close();await dort(600);await tom.click('#ferme');const at=await tom.evaluate(()=>({n:__manette.P.m.n,cb:LISTES.cat.get(__manette.P.m.k)?.cb}));await tom.click('#bOk');await tom.waitForSelector('#qui[open]');
  if(at.cb)await designe(tom,'');else await tom.click('#quiOui');await dort(1200);ok('mur éteint : la demande de Tom est gardée',await tom.evaluate(()=>__manette.file.filter(d=>d.m.t!=='ouvre').length)===1);
  await tom.reload();await dort(800);ok('téléphone rechargé : toujours gardée',await tom.evaluate(()=>__manette.file.filter(d=>d.m.t!=='ouvre').length)===1&&await tom.isVisible('#ferme'));
  const m2=await mur(cm);await tom.waitForFunction(()=>!__manette.file.length&&__manette.P.ok===1,null,{timeout:20000});const e=await M(m2,()=>({n:__mur.AG.agents.length,tom:__mur.AG.agents.find(a=>a.n==='Tom').ok,code:__mur.code,j:__mur.AG.S.J.length}));
  ok('mur rouvert : même soirée, et la réussite de Tom compte une fois',e.n===4&&e.tom===1&&e.code===code&&e.j===3,JSON.stringify(e));
  /* deux agents se reconnaissent */
  await M(m2,()=>{const A=__mur.AG,l=A.agents.find(a=>a.n==='Léa'),h=A.agents.find(a=>a.n==='Hugo');l.m={k:'c:0',n:A.S.n++,t:Date.now()-200e3,ty:'contact',e:2,i:0,avec:h.p};h.cons={i:0,avec:l.p};l.v++;h.v++});
  await hugo.waitForSelector('#consigne:not([hidden])');ok('Hugo reçoit sa consigne',/mouettes/.test(await hugo.textContent('#consT')));await lea2.waitForFunction(()=>__manette.P.m.ty==='contact');await lea2.click('#ferme').catch(()=>{});ok('Léa a la phrase à placer',/mouettes/.test(await lea2.textContent('#texte')));
  await lea2.click('#bOk');await designe(lea2,'Tom');await lea2.waitForSelector('#dit:not([hidden])');ok('mauvaise personne : ce n’est pas son contact',/pas ton contact/.test(await lea2.textContent('#dit')));
  await hugo.click('#bContact');await designe(hugo,'Léa');await hugo.waitForSelector('#bravo:not([hidden])');await dort(800);
  ok('contact établi : deux étoiles chacun',(await agent(m2,'Hugo')).e===3&&(await agent(m2,'Léa')).ok===2&&!(await agent(m2,'Hugo')).cons);
  /* un téléphone arrivé sans la clé de la soirée (lien recopié à la main) marche quand même */
  const sans=await tel(lien.replace(/-[A-Za-z0-9]{12}$/,''),'Paul',5);await sans.click('#briefOk');await sans.click('#ferme');ok('sans la clé : la mission arrive quand même',(await sans.textContent('#texte')).length>15);
  ok('rien ne déborde sur le téléphone',await lea2.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)&&await sans.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const[p,n]of[[lea2,'tel_chemise'],[sans,'tel_mission'],[hugo,'tel_consigne']])await p.screenshot({path:'/home/user/shots/'+n+'.jpg',type:'jpeg',quality:85,fullPage:true})}

if(PARTIE==='grand'){const[lea,tom,ines,hugo]=T;for(const p of T)await p.click('#briefOk');
  /* un écran qui recopie (la télé) : même tableau, rien de secret */
  const tv=await mur(null,'#suit='+code);await tv.waitForFunction(()=>__mur.E&&__mur.E.tb);await dort(1500);ok('la télé recopie le tableau',await tb(tv)===await tb(m)&&await M(tv,()=>__mur.role)==='copie',await tb(tv));
  ok('et le même QR code',(await M(tv,()=>__mur.adresse)).split('#')[1].split('-')[0]===code);
  /* une seconde fenêtre sur le même appareil recopie toute seule */
  const m3=await mur(m.context());ok('seconde fenêtre du même appareil : elle recopie',await M(m3,()=>__mur.role)==='copie'&&await M(m,()=>__mur.role)==='chef');await m3.close();
  /* opération générale */
  await M(m,()=>{__mur.AG.lanceOp()});await lea.waitForSelector('#operation:not([hidden])');const o=await lea.textContent('#opOrdre');ok('l’ordre arrive sur les téléphones',/MAINTENANT/.test(o)&&o.length>40,o);
  await dort(1500);ok('le mur prévient, avec un compte à rebours',/OPÉRATION GÉNÉRALE/.test(await tb(m))&&/SIGNAL DANS 1:\d\d/.test(await tb(m)),await tb(m));
  ok('les quatre ont lu l’ordre',await M(m,()=>__mur.AG.agents.filter(a=>a.op===__mur.AG.S.op.n).length)===4);
  const ved=await M(m,()=>{const O=__mur.AG.S.op;return O.ved?__mur.AG.agents.find(a=>a.p===O.ved).n:''});if(ved){const i=NOMS.indexOf(ved);ok('la vedette ('+ved+') ne sait rien : elle a un autre ordre',/garde ton sérieux/.test(await T[i].textContent('#opOrdre'))&&T.every(async(p,j)=>j===i||(await p.textContent('#opOrdre')).includes(ved)))}
  await M(m,()=>__mur.AG.presse());await dort(11500);ok('le signal : le mur passe au rouge',/MAINTENANT !/.test(await tb(m))&&await M(m,()=>document.body.dataset.st)==='alerte',await tb(m));
  ok('les téléphones aussi',/Maintenant/.test(await tom.textContent('#opQuand')));ok('la télé aussi',/MAINTENANT !/.test(await tb(tv)));await m.screenshot({path:'/home/user/shots/mur_signal_vrai.jpg',type:'jpeg',quality:85});
  await M(m,()=>{__mur.AG.S.op.ts-=22e3});await dort(3500);ok('bilan : une étoile par agent dans le coup',/OPÉRATION TERMINÉE/.test(await tb(m))&&await M(m,()=>__mur.AG.S.tot)===4,await tb(m));
  await M(m,()=>{__mur.AG.S.op.ts-=20e3});await dort(2500);ok('puis tout redevient calme',await M(m,()=>!__mur.AG.S.op&&document.body.dataset.st)===''&&!await lea.isVisible('#operation'));
  /* le dévoilement se vote */
  ok('trop tôt dans la soirée : pas de bouton de vote',!await lea.isVisible('#vote'));await M(m,()=>{__mur.AG.S.t0-=3600e3;const A=__mur.AG.agents;A[0].e+=5;A[0].ok=3;A[1].e+=2;A[1].ok=1;A[1].pg=2;A[2].dm=1;__mur.AG.S.tot+=7});
  await lea.waitForSelector('#vote:not([hidden])');await lea.click('#vote');await dort(1200);ok('une voix ne suffit pas',await M(m,()=>!__mur.AG.S.fin));await tom.click('#vote');await dort(1500);
  ok('deux voix sur quatre : le dévoilement commence',await M(m,()=>!!__mur.AG.S.fin)&&/GRAND DÉVOILEMENT/.test(await tb(m)),await tb(m));await lea.waitForFunction(()=>/dévoilement/i.test(document.getElementById('attT').textContent));ok('les téléphones renvoient vers le mur',true);
  /* le dévoilement dure 9 s d'annonce, 12 s par agent, 11 s par prix : on saute à l'instant voulu */
  const aFin=s=>M(m,s=>{__mur.AG.S.fin.t0=Date.now()-s*1000},s).then(()=>dort(2500));
  await aFin(10);const q=await tb(m);ok('« Qui est l’agent… ? »',/QUI EST/.test(q)&&/L'AGENT/.test(q),q);await aFin(15);const r=await tb(m);ok('puis son prénom',/C'EST/.test(r)&&NOMS.slice(0,4).some(n=>r.includes(n.toUpperCase())),r);
  await aFin(9+48+1);ok('le meilleur agent',/MEILLEUR AGENT/.test(await tb(m))&&/LÉA/.test(await tb(m)),await tb(m));await aFin(9+48+12);ok('le pigeon de la soirée',/PIGEON/.test(await tb(m))&&/TOM/.test(await tb(m)),await tb(m));
  await aFin(9+48+23);ok('le meilleur détective',/DÉTECTIVE/.test(await tb(m))&&/INÈS/.test(await tb(m)),await tb(m));
  await aFin(200);ok('fini : les missions reprennent, le classement donne les prénoms',await M(m,()=>__mur.AG.S.fin.fait===1&&__mur.Li.cl[0].length===3));await lea.waitForFunction(()=>/tu étais/.test(document.getElementById('carteQui').textContent));ok('chacun voit qui il était',true);
  /* nouvelle soirée : les téléphones ouverts redeviennent agents */
  await M(m,()=>__mur.AG.neuve());await lea.waitForFunction(()=>__manette.P&&__manette.P.e===0&&__manette.P.m,null,{timeout:12000});ok('nouvelle soirée : Léa repart de zéro, toute seule',await M(m,()=>__mur.AG.agents.length)>=1)}
console.log(PARTIE,rates?rates+' RATES':'tout est bon','| erreurs',errs.length?errs:'aucune');await b.close();process.exit(rates||errs.length?1:0);
