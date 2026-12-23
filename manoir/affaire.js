/* Meurtre au manoir : les suspects, leurs secrets, les indices, et la fabrique d'enquêtes.
   Chaque enquête est tirée au sort et vérifiée : une seule personne correspond aux quatre indices.
   Fichier commun à l'écran et aux téléphones. */
/* n : nom complet, c : nom court, de : « de … », f : féminin, k : couleur, m : son mobile s'il est coupable, s : ses secrets [ce que le joueur cache, ce qu'un témoin a vu] */
const SUSPECTS=[
 {cle:'comtesse',n:'La comtesse de Grandsoupir',c:'La comtesse',de:'de la comtesse',f:1,k:'#a35bc4',r:'Noble, ruinée et toujours en retard',
  m:'{V} menaçait de révéler que ses perles sont en plastique.',
  s:[['Tes perles sont fausses : tu les as gagnées à la fête foraine.','enterrer un écrin dans un pot de fleurs, en regardant derrière elle'],['Tu écoutes aux portes, et tu tiens un carnet de ragots très détaillé.','l’oreille collée à une porte, un petit carnet à la main']]},
 {cle:'colonel',n:'Le colonel Baroudin',c:'Le colonel',de:'du colonel',f:0,k:'#8a9a4a',r:'Héros de guerre, selon lui',
  m:'{V} savait que sa plus grande bataille était une partie de petits soldats.',
  s:[['Tu as peur du noir et tu dors avec un ours en peluche, le capitaine Moustache.','courir dans le couloir en serrant quelque chose sous sa veste'],['Tes médailles viennent d’un magasin de farces et attrapes.','jeter une facture au feu en sifflotant']]},
 {cle:'docteur',n:'Le docteur Scalpel',c:'Le docteur',de:'du docteur',f:0,k:'#3fa3a8',r:'Médecin, il s’évanouit à la vue du sang',
  m:'{V} avait découvert que son diplôme était en fait un menu de restaurant.',
  s:[['Ton remède miracle, c’est du sirop de grenadine.','verser un liquide rouge dans une fiole, tout seul dans le noir'],['Tu t’évanouis dès que tu vois du sang, même en peinture.','allongé par terre derrière un rideau, puis se relever comme si de rien n’était']]},
 {cle:'gouvernante',n:'Mademoiselle Plumeau',c:'Mademoiselle Plumeau',de:'de mademoiselle Plumeau',f:1,k:'#c9cedb',r:'Gouvernante, elle sait tout sur tout le monde',
  m:'{V} avait marché avec des bottes sales sur son parquet ciré. Trois fois.',
  s:[['Tu caches la poussière sous les tapis depuis onze ans.','soulever un tapis à toute vitesse et glisser quelque chose dessous'],['Tu essaies les bijoux et les robes des invités quand ils dorment.','sortir d’une chambre qui n’est pas la sienne, un collier autour du cou']]},
 {cle:'notaire',n:'Maître Grimoire',c:'Maître Grimoire',de:'de maître Grimoire',f:0,k:'#b59a6a',r:'Notaire, il facture même ses bonjours',
  m:'{V} allait changer son testament et ne plus rien laisser à son notaire.',
  s:[['Tu as perdu le testament. Tu crois que le chien l’a mangé.','à quatre pattes sous une table, en train de fouiller partout'],['Tu écris des poèmes d’amour, et ils sont vraiment mauvais.','cacher des feuilles froissées dans sa veste en rougissant']]},
 {cle:'voyante',n:'Madame Irma Vapeur',c:'Madame Irma',de:'de madame Irma',f:1,k:'#4f78e0',r:'Voyante, elle n’avait rien vu venir',
  m:'Elle avait prédit la mort de {V}. Il fallait bien que ça arrive un jour.',
  s:[['Ta boule de cristal est un bocal à poissons retourné.','vider de l’eau par la fenêtre, avec un poisson qui gigotait'],['Tu lis les journaux intimes des clients avant de leur prédire l’avenir.','refermer un journal intime d’un coup sec']]},
 {cle:'chef',n:'Le chef Marmiton',c:'Le chef',de:'du chef',f:0,k:'#e0683a',r:'Cuisinier, très susceptible sur la sauce',
  m:'{V} avait demandé du ketchup avec son bœuf en croûte.',
  s:[['Ton grand plat signature sort d’une boîte de conserve.','enterrer une boîte de conserve vide sous la salade'],['Tu as fait tomber le rôti par terre, puis tu l’as servi quand même.','essuyer quelque chose par terre, puis le remettre sur un plat']]},
 {cle:'aviatrice',n:'Lady Pénélope Zinc',c:'Lady Pénélope',de:'de lady Pénélope',f:1,k:'#c98a4a',r:'Aviatrice, elle se pose où elle peut',
  m:'{V} refusait de lui rembourser l’avion garé dans sa véranda.',
  s:[['Tu as le vertige : ton avion n’a jamais quitté le sol.','agrippée à la rampe de l’escalier, les yeux fermés'],['Tu t’es posée dans le potager et tu as écrasé toutes les citrouilles.','rentrer du jardin avec un morceau de citrouille dans les cheveux']]},
 {cle:'professeur',n:'Le professeur Boulon',c:'Le professeur',de:'du professeur',f:0,k:'#9fae86',r:'Inventeur du parapluie qui fuit',
  m:'{V} avait déposé à sa place le brevet de la fourchette tournante.',
  s:[['C’est toi qui as fait sauter les plombs, avec ta machine à éplucher les cacahuètes.','près du compteur électrique, un tournevis à la main et les cheveux fumants'],['Tu as fabriqué un robot pour faire tes devoirs de calcul à ta place.','parler tout bas à une valise… et la valise a répondu']]},
 {cle:'baron',n:'Le baron de Vieillefosse',c:'Le baron',de:'du baron',f:0,k:'#c8434f',r:'Baron, il dort dans un cercueil « pour le dos »',
  m:'{V} avait gagné son château aux petits chevaux.',
  s:[['Tu as mis l’argenterie dans ton chapeau, par habitude.','traverser le couloir avec un chapeau qui faisait un bruit de cuillères'],['Ton titre de baron, tu l’as trouvé dans une boîte de céréales.','découper une boîte de céréales à la bougie']]},
 {cle:'danseuse',n:'Miss Dolly Paillette',c:'Miss Dolly',de:'de miss Dolly',f:1,k:'#f0609a',r:'Vedette de cabaret, elle entre toujours en musique',
  m:'{V} avait quitté la salle en plein milieu de sa grande chanson.',
  s:[['Tu chantes en play-back depuis le début de ta carrière.','cacher un tourne-disque sous sa cape'],['Tu répétais un numéro de claquettes interdit au manoir après 22 heures.','faire des gestes bizarres dans le noir, avec un bruit de talons']]},
 {cle:'jardinier',n:'Firmin Sécateur',c:'Firmin',de:'de Firmin',f:0,k:'#5fae5a',r:'Jardinier, il parle surtout aux tomates',
  m:'{V} voulait remplacer le potager par un parking.',
  s:[['Toutes tes roses sont en plastique : tu as la main noire.','arroser des fleurs avec un plumeau'],['Tu donnes un prénom à chaque légume, et tu leur chantes des berceuses.','chanter une berceuse à un poireau, à genoux dans la terre']]}];
const PIECES=[['la bibliothèque','Bibliothèque'],['le salon de musique','Salon de musique'],['la serre','Serre'],['le bureau','Bureau'],['le grand hall','Grand hall'],['la salle de billard','Billard'],['la cuisine','Cuisine'],['la salle à manger','Salle à manger'],['la chambre bleue','Chambre']];
const dans=i=>'dans '+PIECES[i][0],Maj=s=>s[0].toUpperCase()+s.slice(1);
/* les quatre traits : i = indice au sol [titre, texte], moi = sur la fiche, lui = ce qu'un témoin a remarqué, q = question à poser */
const TRAITS={
 main:{nom:'Sa main',q:'Avec quelle main écris-tu ?',v:{
  gauche:{i:['Un gant gauche usé','Le coup a été porté de la main gauche.'],moi:'Tu fais tout de la main gauche.',lui:'fait tout de la main gauche',c:'Main gauche'},
  droite:{i:['Un gant droit usé','Le coup a été porté de la main droite.'],moi:'Tu fais tout de la main droite.',lui:'fait tout de la main droite',c:'Main droite'}}},
 parfum:{nom:'Son odeur',q:'Quelle odeur laisses-tu derrière toi ?',v:{
  violette:{i:['Un parfum de violette','L’assassin sent la violette.'],moi:'Tu sens la violette.',lui:'sent la violette',c:'Violette'},
  tabac:{i:['Une pipe encore tiède','L’assassin sent le tabac de pipe.'],moi:'Tu sens le tabac de pipe.',lui:'sent le tabac de pipe',c:'Tabac de pipe'},
  menthe:{i:['Des bonbons à la menthe','L’assassin sent la menthe.'],moi:'Tu sens la menthe.',lui:'sent la menthe',c:'Menthe'}}},
 semelle:{nom:'Ses chaussures',q:'Que portais-tu aux pieds hier soir ?',v:{
  bottes:{i:['Des traces de bottes','L’assassin portait des bottes.'],moi:'Hier soir, tu portais des bottes.',lui:'portait des bottes hier soir',c:'Bottes'},
  vernis:{i:['Des traces de souliers vernis','L’assassin portait des souliers vernis.'],moi:'Hier soir, tu portais des souliers vernis.',lui:'portait des souliers vernis hier soir',c:'Souliers vernis'},
  pantoufles:{i:['Une paire de pantoufles','L’assassin portait des pantoufles.'],moi:'Hier soir, tu portais des pantoufles.',lui:'portait des pantoufles hier soir',c:'Pantoufles'}}},
 verre:{nom:'Sa boisson',q:'Qu’as-tu bu après le dîner ?',v:{
  porto:{i:['Un verre de porto','L’assassin a bu du porto.'],moi:'Après le dîner, tu as bu du porto.',lui:'a bu du porto après le dîner',c:'Porto'},
  champagne:{i:['Une coupe de champagne','L’assassin a bu du champagne.'],moi:'Après le dîner, tu as bu du champagne.',lui:'a bu du champagne après le dîner',c:'Champagne'},
  tisane:{i:['Une tasse de tisane','L’assassin a bu une tisane.'],moi:'Après le dîner, tu as bu une tisane.',lui:'a bu une tisane après le dîner',c:'Tisane'}}}};
const VICTIMES=[
 {n:'Lord Archibald',r:'Le maître des lieux, 82 ans, 14 testaments.'},{n:'L’oncle Gédéon',r:'Il racontait la même blague depuis 1912.'},{n:'La marquise Yolande',r:'Elle trichait au bridge, et tout le monde le savait.'},
 {n:'Le banquier Picsou-Laforêt',r:'Il prêtait un parapluie et réclamait un orage.'},{n:'Le majordome Ambroise',r:'Pour une fois, ce n’est pas lui.'},{n:'Tante Hortense',r:'Elle avait un avis sur tout, et surtout sur vous.'}];
const ARMES={chandelier:'le chandelier en or',tisonnier:'le tisonnier de la cheminée',rouleau:'le rouleau à pâtisserie',poison:'une fiole de poison',corde:'le cordon du rideau',billard:'une boule de billard dans une chaussette',saucisson:'un saucisson très, très sec',cle:'une clé à molette'};
/* gages : l'assassin démasqué, ou tous ceux qui ont accusé un innocent */
const PEINES=['Avoue ton crime en chantant, comme à l’opéra.','Rejoue la scène du crime au ralenti, avec les bruitages.','Fais un discours d’excuses à un coussin, très sincère.','Défile menottes aux poignets, comme une star qui sort de l’avion.','Tu plaides la folie : prouve-le pendant dix secondes.','Meurs à ton tour, le plus longtemps et le plus mal possible.',
 'Fais ta photo de police : de face, de profil, et de profil vexé.','Explique ton crime en langage des signes inventé.','Demande pardon à genoux, avec l’accent de ton choix.','Évade-toi de prison en mime, projecteurs compris.','Présente la météo de ta cellule pour les vingt prochaines années.','Danse le tango avec l’arme du crime, invisible.'];
const PEINES_TOUS=['Saluez l’assassin comme une reine : il vous a bien eus.','Faites tous une photo de police, l’air très coupable.','Applaudissez l’assassin debout pendant dix secondes.','Marchez en file indienne en cherchant des traces avec une loupe invisible.','Dites tous ensemble : « Élémentaire, je n’avais rien compris ! »','Mimez tous un détective qui glisse sur une peau de banane.','Faites le tour de la pièce à reculons, chapeau bas.','Chacun présente ses excuses à la personne accusée à tort.'];

const hasard=L=>L[Math.random()*L.length|0],melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
/* joueurs : [{ci, bot}] ; rend l'affaire complète. Les souvenirs de chacun arrivent en quatre vagues (0 à 3). */
function nouvelleAffaire(joueurs,avant={}){
  const N=joueurs.length,cles=Object.keys(TRAITS),hum=joueurs.map((_,i)=>i).filter(i=>!joueurs[i].bot);
  const coupable=hum.length>=3?hasard(hum.length>3&&hum.includes(avant.i)&&Math.random()<.6?hum.filter(i=>i!==avant.i):hum):hasard(joueurs.map((_,i)=>i).filter(i=>joueurs[i].bot));
  let T,ordre,essai=0;
  /* traits : le coupable est seul à cocher les quatre indices, et le doute ne se referme qu'à la fin */
  for(;;){essai++;ordre=melange(cles);if(ordre[3]==='main')[ordre[3],ordre[0]]=[ordre[0],ordre[3]];
    T=joueurs.map(()=>Object.fromEntries(cles.map(k=>[k,hasard(Object.keys(TRAITS[k].v))])));
    const reste=[1,2,3,4].map(n=>joueurs.filter((_,i)=>ordre.slice(0,n).every(k=>T[i][k]===T[coupable][k])).length);
    if(reste[3]===1&&(essai>4000||reste[0]>=Math.min(N-1,Math.ceil(N*.45))&&reste[1]>=2&&(N<6||reste[2]>=2)&&T.every((t,i)=>i===coupable||cles.some(k=>t[k]===T[coupable][k]))))break}
  /* alibis : le crime a eu lieu dans une pièce, une autre est restée vide ; à deux dans une pièce, on s'entend sans se voir */
  const L=melange([0,1,2,3,4,5,6,7,8]),crime=L.pop(),vide=L.pop(),lieux=joueurs.map(()=>-1),inn=melange(joueurs.map((_,i)=>i).filter(i=>i!==coupable));
  inn.forEach((i,k)=>{lieux[i]=L[k%L.length]});if(N>=6&&N<=8&&inn.length>4)lieux[inn[1]]=lieux[inn[0]];lieux[coupable]=crime;
  const seul=i=>!inn.some(j=>j!==i&&lieux[j]===lieux[i]),occupee=lieux[hasard(inn.filter(seul).length?inn.filter(seul):inn)];
  /* souvenirs */
  const nom=i=>SUSPECTS[joueurs[i].ci],S=joueurs.map(j=>{const s=SUSPECTS[j.ci].s;return Math.random()*s.length|0}),V=joueurs.map(()=>[[],[],[],[]]),pris=new Set(),charge=[];
  const cercle=melange(joueurs.map((_,i)=>i));cercle.forEach((i,k)=>{let j=cercle[(k+1)%N];if(j===coupable)j=cercle[(k+2)%N];if(j===i)j=cercle[(k+N-1)%N];if(j!==coupable&&j!==i)V[i][0].push('Vers 22 h 50, tu as vu '+nom(j).c.replace(/^L/,'l').replace(/^M/,'m')+' '+nom(j).s[S[j]][1]+'.')});
  const fait=(i,j,k,v)=>{pris.add(j+k);V[i][v].push(nom(j).c+' '+TRAITS[k].v[T[j][k]].lui+'.')};
  /* de vrais témoins contre le coupable, chacun sur un trait différent */
  const nT=N<=4?2:N<=7?3:4,tem=melange(inn);melange(cles).slice(0,nT).forEach((k,q)=>{const i=tem[q%tem.length];fait(i,coupable,k,1+q%3);charge.push({i,k})});
  for(let v=1;v<4;v++)for(const i of melange(joueurs.map((_,q)=>q))){if(V[i][v].length)continue;const C=[];for(const j of inn)if(j!==i)for(const k of cles)if(!pris.has(j+k))C.push([j,k]);
    if(!C.length){V[i][v].push('Rien de nouveau ne te revient. Écoute bien les autres.');continue}const mieux=C.filter(([j,k])=>(T[j][k]===T[coupable][k])===(Math.random()<.45)),[j,k]=hasard(mieux.length?mieux:C);fait(i,j,k,v)}
  const [i1,i2,i3,i4]=ordre,piecesIndices=melange([0,1,2,3,4,5,6,7,8].filter(p=>p!==crime)).slice(0,3);
  return{N,joueurs,coupable,T,ordre,crime,vide,lieux,seul:joueurs.map((_,i)=>seul(i)),S,V,charge,choixAlibi:melange([vide,occupee]),
    indices:ordre.map((k,q)=>({k,v:T[coupable][k],p:[crime,...piecesIndices][q]})),victime:hasard(VICTIMES.filter(v=>v.n!==avant.v)),arme:hasard(Object.keys(ARMES).filter(a=>a!==avant.a))}}
/* ce qu'un suspect joué par le manoir raconte à chaque acte (le coupable ment) */
function deposition(A,i,acte){const s=SUSPECTS[A.joueurs[i].ci],ment=i===A.coupable,L=[];
  if(acte===0){const p=A.alibi?.[i]??A.lieux[i];L.push('À 23 h, j’étais '+dans(p)+'. '+(ment||A.seul[i]?'Je n’ai entendu personne.':'J’ai entendu respirer tout près de moi.'))}
  else{const k=A.ordre[acte-1],vrai=A.T[i][k],v=ment?(A.faux??={})[k]??=hasard(Object.keys(TRAITS[k].v).filter(x=>x!==vrai)):vrai;
    L.push({main:'J’écris de la main ',parfum:'On me dit que je sens ',semelle:'Hier soir, je portais des ',verre:'Après le dîner, j’ai bu '}[k]+{gauche:'gauche.',droite:'droite.',violette:'la violette.',tabac:'le tabac de pipe.',menthe:'la menthe.',bottes:'bottes.',vernis:'souliers vernis.',pantoufles:'pantoufles.',porto:'du porto.',champagne:'du champagne.',tisane:'une tisane.'}[v]);
    if(!ment)L.push(...A.V[i][acte].filter(t=>!t.startsWith('Rien')))}
  return{ci:A.joueurs[i].ci,t:L.join(' ')}}
if(typeof module!=='undefined')module.exports={SUSPECTS,PIECES,TRAITS,nouvelleAffaire,deposition};
