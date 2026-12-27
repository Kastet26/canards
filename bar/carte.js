/* La carte du bar : ce qu'il peut y avoir dans les placards (STOCK) et les boissons (CARTE). Chargé par l'écran et par les téléphones.
   Une boisson n'est proposée que si tout ce qu'elle demande est coché dans « Ce qu'il y a au bar » ; un ingrédient marqué 1 en fin de ligne
   est facultatif. Les doses sont celles d'un verre (4 cl d'alcool fort au plus).
   Pour ajouter une boisson d'origine : une entrée ici, sa photo dans img/ (outils/verres.py et outils/images.py) et sa teinte dans teintes.js.
   L'hôte, lui, retouche la carte depuis l'écran du bar (atelier.js) : voir « la carte personnelle » en bas de ce fichier. */
const STOCK=[
  ['Les bouteilles',[['rhum','Rhum blanc',1],['whisky','Whisky',1],['vodka','Vodka',1],['gin','Gin',1],['tequila','Tequila',0],['aperol','Aperol',1],['cassis','Crème de cassis',1],['triplesec','Triple sec',0],['pastis','Pastis',1],['bulles','Champagne ou crémant',1],['vinblanc','Vin blanc',1],['vinrouge','Vin rouge',1],['biere','Bière',1]]],
  ['Sans alcool',[['gazeuse','Eau gazeuse',1],['limonade','Limonade',1],['tonic','Tonic',1],['cola','Cola',1],['gingerbeer','Ginger beer',0],['jorange','Jus d’orange',1],['jananas','Jus d’ananas',1],['jpomme','Jus de pomme',1],['pommepet','Jus de pomme pétillant',0],['coco','Lait de coco',0],['lait','Lait',1],['cafe','Café',1]]],
  ['Sirops et placard',[['grenadine','Sirop de grenadine',1],['smenthe','Sirop de menthe',1],['sucre','Sucre de canne',1],['miel','Miel',1],['chocolat','Chocolat ou cacao',1],['cannelle','Cannelle',1],['chantilly','Chantilly',0],['sel','Sel',1]]],
  ['Le frais',[['citronvert','Citrons verts',1],['citron','Citrons',1],['orange','Oranges',1],['menthe','Menthe fraîche',1],['concombre','Concombre',0],['glacons','Glaçons',1]]]];
const NOM_STOCK={};for(const[,L]of STOCK)for(const[k,n]of L)NOM_STOCK[k]=n;

/* k : clé (et nom de la photo), n : nom, s : 1 sans alcool, g : rubrique (s sans alcool, c cocktails, v tout simple), c : 1 servi chaud,
   v : le verre, d : une phrase, i : [dose, ingrédient, clé du stock ou '', 1 si facultatif], p : les gestes, dans l'ordre */
const CARTE=[
 {k:'vmojito',n:'Virgin mojito',s:1,g:'s',v:'Grand verre',d:'Menthe, citron vert et bulles : tout le mojito, sans le rhum.',
  i:[['½','citron vert, en quartiers','citronvert'],['8 feuilles','de menthe','menthe'],['2 c. à café','de sucre de canne','sucre'],['15 cl','d’eau gazeuse','gazeuse'],['','glaçons, pilés si possible','glacons']],
  p:['Dans le verre, écrase doucement le citron vert avec le sucre.','Ajoute la menthe et presse-la à peine : elle parfume sans devenir amère.','Remplis de glace, complète avec l’eau gazeuse et remue de bas en haut.']},
 {k:'cendrillon',n:'Cendrillon',s:1,g:'s',v:'Grand verre',d:'Orange, ananas et une pointe de grenadine. À boire avant minuit.',
  i:[['8 cl','de jus d’orange','jorange'],['8 cl','de jus d’ananas','jananas'],['1 trait','de grenadine','grenadine'],['','glaçons','glacons'],['1 rondelle','d’orange','orange',1]],
  p:['Remplis le verre de glaçons.','Verse le jus d’orange puis le jus d’ananas.','Termine par un trait de grenadine et pose la rondelle d’orange sur le bord.']},
 {k:'shirley',n:'Shirley Temple',s:1,g:'s',v:'Grand verre',d:'Limonade bien fraîche et grenadine, le cocktail des stars de moins de dix ans.',
  i:[['2 cl','de grenadine','grenadine'],['18 cl','de limonade','limonade'],['','glaçons','glacons'],['1 trait','de jus de citron','citron',1]],
  p:['Remplis le verre de glaçons.','Verse la grenadine, puis la limonade tout doucement.','Remue une seule fois, pour garder le dégradé.']},
 {k:'soleil',n:'Lever de soleil',s:1,g:'s',v:'Grand verre',d:'Jus d’orange et grenadine qui tombe au fond : le soleil se lève dans le verre.',
  i:[['15 cl','de jus d’orange','jorange'],['2 cl','de grenadine','grenadine'],['','glaçons','glacons'],['1 rondelle','d’orange','orange',1]],
  p:['Remplis le verre de glaçons et verse le jus d’orange.','Fais couler la grenadine le long du verre : elle descend toute seule.','Ne remue surtout pas, c’est ce qui fait le lever de soleil.']},
 {k:'citronnade',n:'Citronnade maison',s:1,g:'s',v:'Grand verre',d:'Un citron pressé, un peu de sucre, beaucoup de fraîcheur.',
  i:[['1','citron pressé','citron'],['2 c. à café','de sucre de canne','sucre'],['15 cl','d’eau fraîche, plate ou gazeuse',''],['','glaçons','glacons'],['','quelques feuilles de menthe','menthe',1]],
  p:['Presse le citron dans le verre et fais fondre le sucre dedans.','Ajoute les glaçons et l’eau bien fraîche.','Remue, puis décore avec la menthe.']},
 {k:'diabolomenthe',n:'Diabolo menthe',s:1,g:'s',v:'Grand verre',d:'Le classique des terrasses : sirop de menthe et limonade.',
  i:[['2 cl','de sirop de menthe','smenthe'],['18 cl','de limonade','limonade'],['','glaçons','glacons',1]],
  p:['Verse le sirop de menthe au fond du verre.','Ajoute les glaçons, puis la limonade bien fraîche.','Un petit coup de cuillère et c’est prêt.']},
 {k:'diabologrenadine',n:'Diabolo grenadine',s:1,g:'s',v:'Grand verre',d:'Limonade et grenadine : rouge, pétillant, imbattable.',
  i:[['2 cl','de grenadine','grenadine'],['18 cl','de limonade','limonade'],['','glaçons','glacons',1],['1 rondelle','de citron','citron',1]],
  p:['Verse la grenadine au fond du verre.','Ajoute les glaçons, puis la limonade bien fraîche.','Un petit coup de cuillère et c’est prêt.']},
 {k:'concombre',n:'Tonic concombre',s:1,g:'s',v:'Grand verre',d:'Tout d’un gin tonic, sauf le gin. Très frais, un peu amer.',
  i:[['15 cl','de tonic','tonic'],['3 lamelles','de concombre','concombre'],['1 rondelle','de citron vert','citronvert',1],['','glaçons','glacons']],
  p:['Tapisse le verre avec les lamelles de concombre.','Remplis de glaçons et verse le tonic doucement.','Pose la rondelle de citron vert sur le bord.']},
 {k:'vcolada',n:'Virgin colada',s:1,g:'s',v:'Grand verre',d:'Ananas et coco, tout doux, comme en vacances.',
  i:[['12 cl','de jus d’ananas','jananas'],['4 cl','de lait de coco','coco'],['1 c. à café','de sucre de canne','sucre',1],['','glaçons','glacons']],
  p:['Verse le jus d’ananas, le lait de coco et le sucre dans un shaker ou un bocal fermé.','Ajoute des glaçons et secoue dix secondes.','Verse dans le verre, glaçons compris.']},
 {k:'bullesenfants',n:'Bulles de fête',s:1,g:'s',v:'Flûte',d:'Jus de pomme pétillant servi dans une vraie flûte, pour trinquer avec tout le monde.',
  i:[['12 cl','de jus de pomme pétillant, bien frais','pommepet']],
  p:['Penche la flûte et verse doucement, pour garder les bulles.','Trinque en regardant dans les yeux.']},
 {k:'pommechaude',n:'Pomme chaude de Noël',s:1,g:'s',c:1,v:'Tasse',d:'Jus de pomme chaud, miel et cannelle. Ça sent Noël dans toute la pièce.',
  i:[['20 cl','de jus de pomme','jpomme'],['1 c. à café','de miel','miel'],['1 bâton ou 1 pincée','de cannelle','cannelle'],['1 rondelle','d’orange','orange',1]],
  p:['Fais chauffer le jus de pomme avec la cannelle, sans le laisser bouillir.','Verse dans la tasse et fais fondre le miel.','Ajoute la rondelle d’orange. Attention, c’est chaud !']},
 {k:'chocolat',n:'Chocolat chaud',s:1,g:'s',c:1,v:'Tasse',d:'Un vrai chocolat chaud, épais, avec son nuage de chantilly.',
  i:[['20 cl','de lait','lait'],['3 carrés','de chocolat, ou 2 cuillères de cacao','chocolat'],['','chantilly','chantilly',1]],
  p:['Fais chauffer le lait doucement.','Ajoute le chocolat et remue jusqu’à ce qu’il soit bien fondu.','Verse dans la tasse et coiffe de chantilly. Attention, c’est chaud !']},
 {k:'eau',n:'Château La Pompe',s:1,g:'v',v:'Verre',d:'Le grand cru du robinet, servi bien frais. Toujours une bonne idée.',
  i:[['20 cl','d’eau bien fraîche',''],['','glaçons','glacons',1],['1 rondelle','de citron','citron',1]],
  p:['Glaçons, eau fraîche, rondelle de citron.','Servi avec le sourire.']},

 {k:'mojito',n:'Mojito',s:0,g:'c',v:'Grand verre',d:'Rhum, menthe fraîche et citron vert sur glace pilée.',
  i:[['4 cl','de rhum blanc','rhum'],['½','citron vert, en quartiers','citronvert'],['8 feuilles','de menthe','menthe'],['2 c. à café','de sucre de canne','sucre'],['','eau gazeuse','gazeuse'],['','glaçons, pilés si possible','glacons']],
  p:['Dans le verre, écrase doucement le citron vert avec le sucre.','Ajoute la menthe, presse-la à peine, puis verse le rhum.','Remplis de glace, complète d’eau gazeuse et remue de bas en haut.']},
 {k:'spritz',n:'Spritz',s:0,g:'c',v:'Verre ballon',d:'Aperol, bulles et une rondelle d’orange. Trois, deux, un.',
  i:[['6 cl','d’Aperol','aperol'],['9 cl','de bulles','bulles'],['3 cl','d’eau gazeuse','gazeuse'],['1 rondelle','d’orange','orange',1],['','glaçons','glacons']],
  p:['Remplis le verre de glaçons.','Verse les bulles, puis l’Aperol, puis l’eau gazeuse.','Glisse la rondelle d’orange et remue une seule fois.']},
 {k:'gintonic',n:'Gin tonic',s:0,g:'c',v:'Verre ballon',d:'Gin, tonic, beaucoup de glace. Simple et net.',
  i:[['4 cl','de gin','gin'],['12 cl','de tonic','tonic'],['1 rondelle','de citron','citron',1],['','glaçons','glacons']],
  p:['Remplis le verre de glaçons jusqu’en haut.','Verse le gin, puis le tonic le long du verre.','Ajoute la rondelle de citron, sans remuer.']},
 {k:'kirroyal',n:'Kir royal',s:0,g:'c',v:'Flûte',d:'Un doigt de crème de cassis sous les bulles.',
  i:[['1 cl','de crème de cassis','cassis'],['10 cl','de bulles bien fraîches','bulles']],
  p:['Verse la crème de cassis au fond de la flûte.','Complète doucement avec les bulles, flûte penchée.']},
 {k:'kir',n:'Kir',s:0,g:'c',v:'Verre à vin',d:'Vin blanc et crème de cassis, l’apéritif de toujours.',
  i:[['1 cl','de crème de cassis','cassis'],['10 cl','de vin blanc bien frais','vinblanc']],
  p:['Verse la crème de cassis au fond du verre.','Complète avec le vin blanc.']},
 {k:'sunrise',n:'Tequila sunrise',s:0,g:'c',v:'Grand verre',d:'Tequila, jus d’orange et grenadine qui dessine le lever de soleil.',
  i:[['4 cl','de tequila','tequila'],['12 cl','de jus d’orange','jorange'],['2 cl','de grenadine','grenadine'],['','glaçons','glacons'],['1 rondelle','d’orange','orange',1]],
  p:['Remplis le verre de glaçons, verse la tequila puis le jus d’orange.','Fais couler la grenadine le long du verre : elle descend toute seule.','Ne remue pas.']},
 {k:'pinacolada',n:'Piña colada',s:0,g:'c',v:'Grand verre',d:'Rhum, ananas et coco. Les vacances dans un verre.',
  i:[['4 cl','de rhum blanc','rhum'],['12 cl','de jus d’ananas','jananas'],['4 cl','de lait de coco','coco'],['','glaçons','glacons']],
  p:['Verse le rhum, le jus d’ananas et le lait de coco dans un shaker ou un bocal fermé.','Ajoute des glaçons et secoue dix secondes.','Verse dans le verre, glaçons compris.']},
 {k:'cubalibre',n:'Cuba libre',s:0,g:'c',v:'Grand verre',d:'Rhum, cola et citron vert.',
  i:[['4 cl','de rhum blanc','rhum'],['12 cl','de cola','cola'],['¼','de citron vert','citronvert'],['','glaçons','glacons']],
  p:['Remplis le verre de glaçons.','Presse le quartier de citron vert au-dessus et laisse-le tomber dedans.','Verse le rhum, puis le cola.']},
 {k:'mule',n:'Moscow mule',s:0,g:'c',v:'Tasse ou grand verre',d:'Vodka, ginger beer et citron vert. Ça pique juste ce qu’il faut.',
  i:[['4 cl','de vodka','vodka'],['12 cl','de ginger beer','gingerbeer'],['½','citron vert pressé','citronvert'],['','glaçons','glacons'],['','menthe','menthe',1]],
  p:['Remplis la tasse de glaçons.','Verse la vodka et le jus de citron vert.','Complète avec la ginger beer et décore de menthe.']},
 {k:'margarita',n:'Margarita',s:0,g:'c',v:'Coupe',d:'Tequila, citron vert, et le bord du verre givré au sel.',
  i:[['4 cl','de tequila','tequila'],['2 cl','de triple sec','triplesec'],['2 cl','de jus de citron vert','citronvert'],['','sel fin, pour le bord','sel'],['','glaçons, pour le shaker','glacons']],
  p:['Frotte le bord de la coupe avec du citron vert, puis retourne-la dans le sel.','Secoue la tequila, le triple sec et le jus de citron vert avec des glaçons.','Verse dans la coupe en retenant les glaçons.']},
 {k:'planteur',n:'Punch planteur',s:0,g:'c',v:'Verre',d:'Rhum et jus de fruits, une pincée de cannelle.',
  i:[['4 cl','de rhum blanc','rhum'],['6 cl','de jus d’orange','jorange'],['6 cl','de jus d’ananas','jananas'],['1 cl','de grenadine','grenadine'],['1 pincée','de cannelle','cannelle',1],['','glaçons','glacons']],
  p:['Remplis le verre de glaçons.','Verse le rhum, les deux jus, puis la grenadine.','Remue et termine par la cannelle.']},
 {k:'tipunch',n:'Ti-punch',s:0,g:'c',v:'Petit verre',d:'Rhum, citron vert, sucre de canne. Chacun prépare sa propre mort, dit-on aux Antilles.',
  i:[['4 cl','de rhum blanc','rhum'],['1 quartier','de citron vert','citronvert'],['1 c. à café','de sucre de canne','sucre']],
  p:['Presse le quartier de citron vert dans le verre et laisse-le dedans.','Ajoute le sucre de canne et remue.','Verse le rhum. Pas de glaçon, c’est la règle.']},
 {k:'vinchaud',n:'Vin chaud',s:0,g:'c',c:1,v:'Tasse',d:'Vin rouge, orange et cannelle, comme au marché de Noël.',
  i:[['15 cl','de vin rouge','vinrouge'],['1 c. à soupe','de sucre','sucre'],['1 bâton ou 1 pincée','de cannelle','cannelle'],['1 rondelle','d’orange','orange',1]],
  p:['Fais chauffer le vin avec le sucre et la cannelle, sans le laisser bouillir.','Verse dans la tasse et ajoute la rondelle d’orange.','Attention, c’est chaud !']},
 {k:'irish',n:'Irish coffee',s:0,g:'c',c:1,v:'Tasse',d:'Café chaud, whisky et chantilly par-dessus.',
  i:[['4 cl','de whisky','whisky'],['10 cl','de café chaud','cafe'],['1 c. à café','de sucre','sucre'],['','chantilly','chantilly']],
  p:['Fais fondre le sucre dans le café chaud, au fond de la tasse.','Ajoute le whisky.','Dépose la chantilly par-dessus, sans remuer. On boit le café à travers la crème.']},
 {k:'bulles',n:'Coupe de bulles',s:0,g:'v',v:'Coupe ou flûte',d:'Champagne ou crémant, bien frais.',
  i:[['10 cl','de bulles bien fraîches','bulles']],
  p:['Penche le verre et verse doucement, en deux fois.']},
 {k:'vinblanc',n:'Verre de vin blanc',s:0,g:'v',v:'Verre à vin',d:'Servi frais.',
  i:[['12 cl','de vin blanc','vinblanc']],
  p:['Un tiers du verre, pas plus : il reste frais plus longtemps.']},
 {k:'vinrouge',n:'Verre de vin rouge',s:0,g:'v',v:'Verre à vin',d:'À température de la pièce, ou presque.',
  i:[['12 cl','de vin rouge','vinrouge']],
  p:['Un tiers du verre, pour qu’il respire.']},
 {k:'biere',n:'Bière',s:0,g:'v',v:'Verre à bière',d:'Bien fraîche, avec deux doigts de mousse.',
  i:[['25 cl','de bière','biere']],
  p:['Penche le verre, verse le long de la paroi, puis redresse à la fin pour la mousse.']},
 {k:'monaco',n:'Monaco',s:0,g:'v',v:'Verre à bière',d:'Bière, limonade et grenadine.',
  i:[['1 cl','de grenadine','grenadine'],['5 cl','de limonade','limonade'],['20 cl','de bière','biere']],
  p:['Verse la grenadine, puis la limonade.','Complète avec la bière, verre penché.']},
 {k:'pastis',n:'Pastis',s:0,g:'v',v:'Grand verre',d:'Le petit jaune : un volume de pastis, cinq volumes d’eau fraîche.',
  i:[['2 cl','de pastis','pastis'],['10 cl','d’eau bien fraîche',''],['','glaçons','glacons',1]],
  p:['Verse le pastis.','Ajoute l’eau fraîche : il se trouble.','Les glaçons en dernier, jamais avant l’eau.']},
 {k:'whisky',n:'Whisky',s:0,g:'v',v:'Verre bas',d:'Sec, ou sur un gros glaçon.',
  i:[['4 cl','de whisky','whisky'],['1','gros glaçon','glacons',1]],
  p:['Un glaçon si on aime, puis le whisky.']}];
const BOISSON={};for(const b of CARTE)BOISSON[b.k]=b;
const RUBRIQUES=[['s','Sans alcool'],['c','Cocktails'],['v','Tout simple']];
/* ce qu'on peut servir : manque = Set des clés décochées, sans = soirée (ou invité) sans alcool */
function servable(b,manque,sans){return!(sans&&!b.s)&&b.i.every(x=>!x[2]||x[3]||!manque.has(x[2]))}
const stockDepart=()=>{const m=[];for(const[,L]of STOCK)for(const[k,,on]of L)if(!on)m.push(k);return m};

/* ---------- la carte personnelle ----------
   L'hôte ajoute, modifie et retire des boissons et des ingrédients depuis l'écran du bar (« Modifier la carte », atelier.js). Ses retouches
   tiennent dans un petit objet P, gardé par l'écran et envoyé aux téléphones et aux écrans qui recopient :
     v  : version (une date)                       st : {clé:[nom, rang du groupe]} ingrédients ajoutés ou renommés
     sx : [clés] ingrédients supprimés             b  : {clé:boisson} boissons ajoutées ou modifiées          bx : [clés] boissons d'origine retirées
   Une boisson ajoutée emprunte la photo d'une boisson d'origine (ph). Un ingrédient supprimé dont une boisson a besoin compte comme manquant
   pour de bon (ABSENT) : la boisson quitte la carte jusqu'à ce qu'on la modifie. appliqueCarte(P) refait STOCK, NOM_STOCK, CARTE et BOISSON
   à partir des listes d'origine ; tout ce qui vient de P est nettoyé et borné (LIM), d'où qu'il vienne. */
const STOCK0=JSON.parse(JSON.stringify(STOCK)),CARTE0=JSON.parse(JSON.stringify(CARTE)),ORIGINE={},STOCK0K={},ABSENT=new Set();
for(const b of CARTE0)ORIGINE[b.k]=b;STOCK0.forEach(([,L],g)=>{for(const[k,n]of L)STOCK0K[k]=[n,g]});
const LIM={boissons:70,stock:90,nom:26,phrase:90,verre:22,ingr:7,dose:20,texte:40,gestes:5,geste:90,nomStock:26} /* au-delà, la recette ne se lit plus au mur (outils/tmise.mjs) */,CLE=/^[a-z0-9]{2,12}$/;
const propre=(x,l)=>String(x??'').replace(/[\u0000-\u001f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,l);
function boissonPropre(o,k){if(!o||typeof o!=='object'||!CLE.test(k))return null;const n=propre(o.n,LIM.nom);if(!n)return null;const s=o.s?1:0,g=['s','c','v'].includes(o.g)?o.g:s?'s':'c';
  const i=(Array.isArray(o.i)?o.i:[]).slice(0,LIM.ingr).map(x=>Array.isArray(x)?[propre(x[0],LIM.dose),propre(x[1],LIM.texte),CLE.test(x[2]||'')?x[2]:'',...(x[3]?[1]:[])]:null).filter(x=>x&&x[1]);if(!i.length)return null;
  const b={k,n,s,g:!s&&g==='s'?'c':g};if(o.c)b.c=1;b.v=propre(o.v,LIM.verre)||'Verre';b.d=propre(o.d,LIM.phrase);b.i=i;b.p=(Array.isArray(o.p)?o.p:[]).slice(0,LIM.gestes).map(x=>propre(x,LIM.geste)).filter(Boolean);
  const ph=ORIGINE[o.ph]?o.ph:ORIGINE[k]?k:'eau';if(ph!==k)b.ph=ph;return b}
function cartePropre(P){const R={v:0,st:{},sx:[],b:{},bx:[]};if(!P||typeof P!=='object')return R;R.v=+P.v||0;let n=0;
  for(const[k,x]of Object.entries(P.st&&typeof P.st==='object'?P.st:{})){if(n>=LIM.stock)break;if(!CLE.test(k)||!Array.isArray(x))continue;const nom=propre(x[0],LIM.nomStock);if(!nom)continue;R.st[k]=[nom,STOCK0K[k]?STOCK0K[k][1]:Math.max(0,Math.min(STOCK0.length-1,x[1]|0))];n++}
  R.sx=[...new Set(Array.isArray(P.sx)?P.sx:[])].filter(k=>STOCK0K[k]||R.st[k]);R.bx=[...new Set(Array.isArray(P.bx)?P.bx:[])].filter(k=>ORIGINE[k]);n=0;
  for(const[k,o]of Object.entries(P.b&&typeof P.b==='object'?P.b:{})){if(n>=LIM.boissons)break;const b=boissonPropre(o,k);if(b){R.b[k]=b;n++}}return R}
function appliqueCarte(P){P=cartePropre(P);const sx=new Set(P.sx),bx=new Set(P.bx),la=new Set();
  STOCK.length=0;for(const k in NOM_STOCK)delete NOM_STOCK[k];
  STOCK0.forEach(([t,L],g)=>{const l=[];for(const[k,n,on]of L){const nom=P.st[k]?P.st[k][0]:n;NOM_STOCK[k]=nom;if(!sx.has(k)){l.push([k,nom,on]);la.add(k)}}
    for(const[k,[nom,gg]]of Object.entries(P.st))if(!STOCK0K[k]&&gg===g){NOM_STOCK[k]=nom;if(!sx.has(k)){l.push([k,nom,1]);la.add(k)}}STOCK.push([t,l])});
  CARTE.length=0;for(const k in BOISSON)delete BOISSON[k];
  for(const b of CARTE0)if(!bx.has(b.k))CARTE.push(P.b[b.k]||JSON.parse(JSON.stringify(b)));for(const[k,b]of Object.entries(P.b))if(!ORIGINE[k])CARTE.push(b);
  ABSENT.clear();for(const b of CARTE){BOISSON[b.k]=b;for(const x of b.i)if(x[2]&&!la.has(x[2]))ABSENT.add(x[2])}return P}
/* la photo d'une boisson : la sienne, ou celle qu'elle emprunte */
const imageDe=k=>BOISSON[k]&&BOISSON[k].ph||(ORIGINE[k]?k:'eau');
