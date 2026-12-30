/* Les missions secrètes : tous les textes. C'est le seul fichier à toucher pour ajouter une mission, un mot, un nom de code ou un ordre.
   e : étoiles (1 facile, 2 corsée, 3 folle). ton : 0 pour tout le monde, 1 seulement avec le réglage « Entre amis ».
   Le tableau du mur a des lignes de 22 lettres : ce qu'il annonce (« Julie a dit… ») reste court, et le résumé d'une mission tient en 19 lettres. */
const LISTES=(()=>{
/* faire dire un mot : [mots faciles, mots corsés, mots fous], rangés par famille (la famille sert d'indice sur le mur) */
const MOTS={
  'un nom d’animal':[['girafe','escargot','hamster','dinosaure','canard'],['pingouin','kangourou','hérisson','flamant rose','lama'],['ornithorynque','hippopotame','axolotl']],
  'quelque chose qui se mange':[['raclette','moutarde','crêpe','ananas','camembert'],['cornichon','artichaut','guimauve','choucroute','noix de coco'],['topinambour','pamplemousse','clafoutis']],
  'un nom d’objet':[['parapluie','aspirateur','tire-bouchon','brosse à dents'],['trottinette','trampoline','arrosoir','tondeuse','marteau'],['catapulte','stéthoscope','montgolfière','cornemuse']],
  'un nom de lieu':[['piscine','camping','Bretagne'],['Tour Eiffel','Australie','Belgique','la Lune'],['Himalaya','Tombouctou','Liechtenstein']],
  'le nom d’une célébrité':[['Napoléon','Johnny Hallyday'],['Dracula','Zorro','Mozart'],['Cléopâtre','Sherlock Holmes','Vercingétorix']],
  'un nom de métier':[['plombier','dentiste','boulanger'],['astronaute','notaire','pompier'],['dompteur','sous-préfet','détective privé']],
  'un drôle de mot':[['n’importe quoi','à tes souhaits','oh là là'],['abracadabra','cocorico','patatras'],['saperlipopette','turlututu','abracadabrantesque']]};
/* en plus, du 1er décembre au 2 janvier */
const FETES={'un mot de fête':[['guirlande','bûche','renne','Père Noël','champagne'],['lutin','traîneau','feu d’artifice','bonne résolution','petit papa Noël'],['casse-noisette','papillote','calendrier de l’avent']]};

/* faire faire quelque chose à quelqu'un : [étoiles, ton, l'ordre, court, la question posée à la victime, « Julie … », « Un agent veut vous … »] */
const FAIRE=[
  [1,0,'Fais trinquer quelqu’un trois fois avec toi.','TRINQUER 3 FOIS','As-tu trinqué trois fois avec la même personne ?','a trinqué trois fois','faire trinquer'],
  [1,0,'Fais raconter à quelqu’un un souvenir de vacances.','PARLER VACANCES','As-tu raconté un souvenir de vacances ?','a raconté ses vacances','faire parler de vacances'],
  [1,0,'Emprunte un objet à quelqu’un et garde-le dix minutes.','PRÊTER UN OBJET','As-tu prêté un objet à quelqu’un ?','a prêté un objet','emprunter quelque chose'],
  [1,0,'Échange ta place avec quelqu’un.','CÉDER SA PLACE','As-tu laissé ta place à quelqu’un ?','a cédé sa place','prendre votre place'],
  [1,0,'Fais-toi apporter un verre d’eau.','PORTER DE L’EAU','As-tu apporté de l’eau à quelqu’un ?','a joué les serveurs','faire jouer les serveurs'],
  [1,0,'Regarde longtemps le plafond, jusqu’à ce que quelqu’un le regarde aussi.','VOIR LE PLAFOND','As-tu regardé le plafond ?','a regardé le plafond','faire lever les yeux'],
  [1,0,'Demande « Tu ne trouves pas que ça sent bizarre ? » et fais renifler quelqu’un.','RENIFLER','As-tu reniflé l’air ou un objet ?','a reniflé pour rien','faire renifler'],
  [1,0,'Fais raconter à quelqu’un son pire cadeau.','PIRE CADEAU','As-tu raconté ton pire cadeau ?','a raconté son pire cadeau','faire parler de cadeaux'],
  [1,0,'Tope trois fois dans la main de la même personne.','TOPER 3 FOIS','As-tu topé trois fois dans la même main ?','a topé trois fois','taper dans la main'],
  [1,0,'Fais rire quelqu’un avec une blague vraiment nulle.','BLAGUE NULLE','As-tu ri à une blague nulle ?','a ri à une blague nulle','raconter une blague nulle'],
  [1,0,'Obtiens de quelqu’un une idée de film pour demain.','CONSEILLER UN FILM','As-tu conseillé un film ?','a conseillé un film','faire parler de cinéma'],
  [2,0,'Fais bâiller quelqu’un. C’est contagieux.','BÂILLER','As-tu bâillé ?','a bâillé','faire bâiller'],
  [2,0,'Obtiens un compliment sur ta tenue ou ta coiffure, sans le demander.','UN COMPLIMENT','As-tu fait un compliment sur une tenue ou une coiffure ?','a fait un compliment','voler un compliment'],
  [2,0,'Fais-toi servir à boire sans rien demander.','SERVIR À BOIRE','As-tu servi à boire à quelqu’un ?','a servi à boire','faire remplir son verre'],
  [2,0,'Fais chanter un refrain à quelqu’un.','CHANTER','As-tu chanté un refrain ?','a poussé la chansonnette','faire chanter'],
  [2,0,'Fais imiter un animal à quelqu’un.','IMITER UN ANIMAL','As-tu imité un animal ?','a imité un animal','faire imiter un animal'],
  [2,0,'Fais danser quelqu’un au moins dix secondes.','DANSER','As-tu dansé ?','a dansé','faire danser'],
  [2,0,'Fais lever les deux bras à quelqu’un.','LEVER LES BRAS','As-tu levé les deux bras ?','a levé les deux bras','faire lever les bras'],
  [2,0,'Fais compter quelqu’un jusqu’à dix à voix haute.','COMPTER JUSQU’À 10','As-tu compté jusqu’à dix à voix haute ?','a compté jusqu’à dix','faire compter'],
  [2,0,'Fais prendre un accent à quelqu’un.','PRENDRE UN ACCENT','As-tu pris un accent ?','a pris un drôle d’accent','faire prendre un accent'],
  [2,0,'Prends une photo avec quelqu’un qui tire la langue.','TIRER LA LANGUE','As-tu tiré la langue sur une photo ?','a tiré la langue','prendre en photo'],
  [2,0,'Fais estimer à quelqu’un ton poids en bananes.','POIDS EN BANANES','As-tu donné le poids de quelqu’un en bananes ?','a compté en bananes','poser une question absurde'],
  [2,0,'Parle en chuchotant jusqu’à ce que quelqu’un chuchote aussi.','CHUCHOTER','As-tu chuchoté ?','a chuchoté sans raison','faire chuchoter'],
  [2,0,'Croise les bras face à quelqu’un jusqu’à ce qu’il t’imite.','CROISER LES BRAS','As-tu croisé les bras ?','a croisé les bras','faire copier son geste'],
  [2,0,'Fais applaudir quelqu’un.','APPLAUDIR','As-tu applaudi ?','a applaudi','faire applaudir'],
  [2,0,'Obtiens de quelqu’un une recette de cuisine complète.','DONNER UNE RECETTE','As-tu expliqué une recette de cuisine ?','a donné sa recette','voler une recette'],
  [2,0,'Fais avouer à quelqu’un une chanson qu’il a honte d’aimer.','CHANSON HONTEUSE','As-tu avoué une chanson honteuse ?','aime une chanson honteuse','faire avouer une chanson'],
  [2,0,'Fais imiter à quelqu’un une personne de la soirée.','IMITER UN INVITÉ','As-tu imité quelqu’un de la soirée ?','a imité quelqu’un d’ici','faire faire une imitation'],
  [3,0,'Fais enlever une chaussure à quelqu’un.','ENLEVER 1 CHAUSSURE','As-tu enlevé une chaussure ?','a enlevé une chaussure','faire enlever une chaussure'],
  [3,0,'Fais tourner quelqu’un sur place, un tour complet.','FAIRE UN TOUR','As-tu fait un tour complet sur place ?','a tourné sur place','faire tourner en rond'],
  [3,0,'Fais croire à quelqu’un une histoire complètement fausse, au moins une minute.','GOBER UN BOBARD','As-tu cru une histoire complètement fausse ?','a gobé un énorme bobard','faire gober un bobard'],
  [3,0,'Fais marcher quelqu’un à reculons.','MARCHER À RECULONS','As-tu marché à reculons ?','a marché à reculons','faire reculer'],
  [3,0,'Fais réciter à quelqu’un une poésie ou une fable, même deux vers.','RÉCITER UNE FABLE','As-tu récité une poésie ou une fable ?','a récité une poésie','faire réciter une poésie'],
  [3,0,'Tends un objet à quelqu’un et fais-le répondre « Allô ? » comme au téléphone.','DIRE ALLÔ','As-tu dit « Allô » dans un objet ?','a dit « allô » à un objet','passer un drôle d’appel'],
  [3,0,'Fais-toi appeler par un autre prénom que le tien.','FAUX PRÉNOM','As-tu appelé quelqu’un par un mauvais prénom ?','a mélangé les prénoms','faire mélanger les prénoms'],
  [3,0,'Fais essayer une pompe ou un équilibre à quelqu’un.','FAIRE DU SPORT','As-tu essayé une pompe ou un équilibre ?','a fait du sport en soirée','faire faire du sport'],
  [3,0,'Fais dire « je t’aime » à quelqu’un, à n’importe qui ou à n’importe quoi.','DIRE JE T’AIME','As-tu dit « je t’aime » ?','a dit « je t’aime »','arracher un mot doux'],
  [3,0,'Fais raconter à quelqu’un une bêtise jamais avouée.','AVOUER UNE BÊTISE','As-tu avoué une vieille bêtise ?','a avoué une vieille bêtise','faire avouer une bêtise'],
  [2,1,'Fais avouer à quelqu’un sa dernière recherche sur Internet.','DERNIÈRE RECHERCHE','As-tu avoué ta dernière recherche sur Internet ?','a avoué sa recherche','fouiller votre téléphone'],
  [2,1,'Fais raconter à quelqu’un son pire rendez-vous.','PIRE RENDEZ-VOUS','As-tu raconté ton pire rendez-vous ?','a raconté son pire rendez-vous','faire parler d’amour'],
  [3,1,'Obtiens une déclaration d’amour, même complètement fausse.','DÉCLARATION','As-tu fait une déclaration d’amour ?','a déclaré sa flamme','arracher une déclaration'],
  [3,1,'Fais danser un slow à quelqu’un.','DANSER UN SLOW','As-tu dansé un slow ?','a dansé un slow','faire danser un slow'],
  [3,1,'Fais envoyer par quelqu’un un message avec seulement une licorne.','ENVOYER 1 LICORNE','As-tu envoyé une licorne par message ?','a envoyé une licorne','faire envoyer un message'],
  [3,1,'Fais lire à quelqu’un son dernier message reçu, à voix haute.','LIRE UN MESSAGE','As-tu lu ton dernier message à voix haute ?','a lu son dernier message','faire lire vos messages']];

/* agir soi-même, sans se faire remarquer : [étoiles, ton, l'ordre, court, ce qu'annonce le mur, l'indice « Un agent … »] */
const SOI=[
  [1,0,'Place « comme disait mon oncle plombier » dans une conversation.','ONCLE PLOMBIER','un agent a cité son oncle plombier','a un oncle très bavard'],
  [1,0,'Regarde par la fenêtre et dis « Ils arrivent… », sans rien expliquer.','ILS ARRIVENT','ils arrivent… enfin, c’est ce qu’un agent a dit','surveille la fenêtre'],
  [1,0,'Accueille quelqu’un comme si tu ne l’avais pas vu depuis dix ans.','RETROUVAILLES','un agent a joué les grandes retrouvailles','est beaucoup trop content de vous voir'],
  [1,0,'Place le mot « néanmoins » dans trois phrases.','NÉANMOINS','un agent a dit « néanmoins » trois fois','a un mot préféré'],
  [1,0,'Fais un clin d’œil à trois personnes différentes.','3 CLINS D’ŒIL','trois clins d’œil ont été distribués','a quelque chose dans l’œil'],
  [2,0,'Applaudis une fois, tout seul, et continue comme si de rien n’était.','APPLAUDIR SEUL','cet applaudissement bizarre, c’était un agent','applaudit pour rien'],
  [2,0,'Glisse une petite cuillère sous le coussin ou l’assiette de quelqu’un.','CUILLÈRE CACHÉE','regardez sous vos coussins et vos assiettes','s’intéresse aux petites cuillères'],
  [2,0,'Garde un objet insolite à la main pendant dix minutes.','OBJET INSOLITE','un agent se promène avec un drôle d’objet','ne lâche plus un objet'],
  [2,0,'Finis cinq phrases par « et je n’en dirai pas plus ».','PAS UN MOT DE PLUS','un agent n’en dira pas plus','ne finit pas ses histoires'],
  [2,0,'Serre la main de cinq personnes en disant « Félicitations ».','FÉLICITATIONS','cinq personnes ont été félicitées pour rien','félicite tout le monde'],
  [2,0,'Remercie chaleureusement quelqu’un pour une chose qu’il n’a pas faite.','FAUX MERCI','un agent a dit merci pour rien','est bien trop poli'],
  [2,0,'Change trois objets de place dans la pièce, sans te faire voir.','OBJETS DÉPLACÉS','trois objets ont changé de place','déplace vos affaires'],
  [2,0,'Traverse la pièce à petits pas de pingouin.','PAS DE PINGOUIN','un pingouin a traversé la pièce','marche bizarrement'],
  [3,0,'Parle de toi à la troisième personne pendant cinq minutes.','3E PERSONNE','un agent parle de lui comme d’une star','ne dit plus « je »'],
  [3,0,'Lance un nouveau geste et fais-le copier par trois personnes.','GESTE À LA MODE','trois personnes ont copié un agent','invente une mode'],
  [3,0,'Lance une chanson que tout le monde reprend.','CHANSON LANCÉE','cette chanson, c’était un agent','veut vous entendre chanter'],
  [3,0,'Fais un discours de trente secondes en l’honneur d’un objet de la pièce.','DISCOURS','ce discours était une mission','prépare un discours'],
  [3,0,'Fais ouvrir une fenêtre parce qu’il fait trop chaud, puis refermer parce qu’il fait froid.','FENÊTRE','quelqu’un a ouvert puis fermé la fenêtre','a chaud, puis froid'],
  [3,0,'Invente un souvenir avec un animal et fais-le croire à deux personnes.','FAUX SOUVENIR','deux personnes ont cru un faux souvenir','a une drôle d’histoire à raconter']];
const SOI_FETES=[
  [1,0,'Ajoute « ho ho ho » à la fin de trois phrases.','HO HO HO','ho ho ho, c’était un agent','rit comme le Père Noël'],
  [2,0,'Fredonne un air de fête jusqu’à ce que quelqu’un le reprenne.','AIR DE FÊTE','un agent vous a mis un air dans la tête','fredonne dans son coin']];

/* deux agents doivent se reconnaître : le premier dit la première phrase, l'autre répond la seconde */
const CONTACTS=[
  ['Les mouettes volent bas ce soir.','C’est qu’elles ont trop mangé.'],
  ['Il me faudrait un parapluie vert.','Le mien est resté à Lisbonne.'],
  ['On dit que la Lune est en travaux.','Ils ont promis de finir lundi.'],
  ['Mon chat parle espagnol.','Le mien, seulement le dimanche.'],
  ['J’ai encore perdu mon hélicoptère.','Tu as regardé sous le canapé ?'],
  ['Le facteur a changé de moustache.','Je préférais celle de mardi.'],
  ['Il paraît que les escargots font grève.','Ça n’avance pas beaucoup.'],
  ['Tu as pensé à arroser les chaussures ?','Seulement la gauche.'],
  ['La Tour Eiffel penche, non ?','Seulement quand on la regarde.'],
  ['J’ai rêvé d’un camembert géant.','Le mien avait des roues.'],
  ['On m’a volé un nuage.','Un blanc, avec un manteau ?'],
  ['Le train de 8 heures passe à midi.','Alors prenons le bateau.'],
  ['Les pingouins n’ont pas de genoux.','Si, mais ils les cachent.'],
  ['Il manque une marche à mon escalier.','Je l’ai vue partir en taxi.']];

/* l'opération générale : au signal du mur, tous les agents font la même chose. [l'ordre, ce que dit le mur après] */
const OPERATIONS=[
  ['fige-toi comme une statue, jusqu’à ce que le mur s’éteigne.','ne plus bouger d’un cil'],
  ['applaudis très fort en regardant la porte.','applaudir la porte'],
  ['lève ton verre et crie « Vive la moutarde ! »','crier « Vive la moutarde ! »'],
  ['mets-toi à parler et à bouger au ralenti.','tout faire au ralenti'],
  ['danse sans musique, avec un air très sérieux.','danser très sérieusement'],
  ['montre le plafond du doigt et dis « Il est là ! »','montrer le plafond'],
  ['arrête de parler et regarde ta montre, même si tu n’en as pas.','regarder sa montre'],
  ['mets une main sur ta tête et continue ta conversation.','garder une main sur la tête'],
  ['serre des mains en disant « Enchanté, on se connaît ? »','ne plus se connaître'],
  ['mets-toi à chuchoter, et ne réponds plus autrement.','chuchoter'],
  ['marche comme un pingouin.','marcher comme un pingouin'],
  ['imite un téléphone qui sonne, puis réponds.','imiter un téléphone'],
  ['fais semblant qu’il pleut dans la pièce.','s’abriter de la pluie']];
/* la même chose, mais autour d'une personne qui ne sait rien ({V}) ; elle reçoit LEURRE à la place */
const VEDETTES=[
  ['applaudis {V} comme une star.','applaudir {V}'],
  ['chante « Joyeux anniversaire » à {V}, même si ce n’est pas vrai.','fêter {V}'],
  ['demande un autographe à {V}.','réclamer un autographe à {V}'],
  ['montre {V} du doigt et dis « C’est {V} ! »','reconnaître {V}'],
  ['tourne-toi vers {V} et ne dis plus un mot.','fixer {V} en silence'],
  ['fais une grande révérence à {V}.','saluer {V} bien bas']];
const LEURRE='garde ton sérieux et ne bouge plus, quoi qu’il arrive.';

const NOMS='FLAMANT VELOURS BOUSSOLE CACTUS TANGO PAPRIKA ÉCLIPSE SARDINE DOMINO TORNADE RUBIS PISTACHE CIGALE MISTRAL COBRA CARAMEL ZÉPHYR TOURNESOL GRANIT LIMACE PAPILLON MÉTÉORE HIBOU RÉGLISSE SAFRAN TUBA BROCOLI COMÈTE POIVRE MARMOTTE TOUPIE OURAGAN CAPUCINE BANDIT TULIPE CORSAIRE RADIS GALAXIE PÉLICAN TAMBOUR NOISETTE ICEBERG CASTOR VIOLON LAVANDE TROMPETTE PERROQUET JONQUILLE BISON CERISE'.split(' ');
const NIVEAUX=['Agence de quartier','Agence de la ville','Agence régionale','Agence nationale','Agence internationale','Agence planétaire','Agence galactique'];

/* quand il ne se passe rien : [phrase, suite en jaune]. {n} : nombre d'agents */
const CALME=[
  ['{n} agents sont parmi vous','ouvrez l’œil'],
  ['quelqu’un vous observe','peut-être votre voisin'],
  ['on est trop gentil avec vous ?','c’est suspect'],
  ['démasquez un agent : dites tout haut','ce qu’il essaie de faire'],
  ['une drôle de question ?','c’est sûrement une mission'],
  ['faites confiance à personne','même pas à ce mur'],
  ['votre verre est toujours plein ?','un agent s’en occupe'],
  ['parlez normalement','ils écoutent']];

/* « Une idée ? » sur le téléphone : des façons de s'y prendre, sans rien dire de la mission elle-même */
const IDEES={
  dire:['Joue le trou de mémoire : « Comment ça s’appelle, déjà… ? », et décris la chose.','Montre une photo sur ton téléphone et demande ce que c’est.','Dis une bêtise exprès, avec aplomb. Quelqu’un va te corriger.',
    'Lance un petit quiz, avec ton mot comme réponse.','Mime-le ou dessine-le, et fais deviner.','Raconte une histoire et arrête-toi juste avant le mot.','Amène le sujet, puis tais-toi : les autres finiront par le dire.'],
  faire:['Fais-le toi-même d’abord : on imite sans y penser.','Lance un défi : « Je parie que tu n’y arrives pas. »','Demande un petit service, l’air de rien.','Propose-le à tout le monde : ta cible se sentira moins visée.',
    'Choisis quelqu’un de bien occupé à parler : il se méfiera moins.','Sers-toi d’un complice innocent, sans lui dire pourquoi.'],
  soi:['Agis pendant que quelqu’un d’autre attire l’attention.','Prends ton temps : un geste lent se remarque moins.','Garde une excuse toute prête, au cas où.','Change de groupe ou de pièce : personne ne fera le lien.','Commence tout doucement, puis ose.'],
  contact:['Essaie une personne à la fois, dans une conversation normale.','N’insiste pas : seul ton contact réagira.','Tends l’oreille : ton contact attend cette phrase.']};

/* ---------- le catalogue, mis à plat : chaque mission a une clé stable, gardée dans la soirée ---------- */
const fetes=t=>{const d=t?new Date(t):new Date();return d.getMonth()===11||d.getMonth()===0&&d.getDate()<3},cat=new Map();
const mot=(m,e,fam,fe)=>cat.set('d:'+m,{k:'d:'+m,ty:'dire',e,ton:0,fe,cb:1,t:'Fais dire « '+m+' » à quelqu’un, sans jamais prononcer ce mot toi-même.',s:'DIRE '+(m.length>12?m.slice(0,11)+'.':m).toUpperCase(),q:'As-tu dit « '+m+' » ?',w:'a dit « '+m+' »',i:'veut vous faire dire '+fam});
for(const[o,fe]of[[MOTS,0],[FETES,1]])for(const fam in o)o[fam].forEach((l,e)=>l.forEach(m=>mot(m,e+1,fam,fe)));
for(const[e,ton,t,s,q,w,i]of FAIRE)cat.set('f:'+s,{k:'f:'+s,ty:'faire',e,ton,fe:0,cb:1,t,s,q,w,i:'veut vous '+i});
for(const[L,fe]of[[SOI,0],[SOI_FETES,1]])for(const[e,ton,t,s,w,i]of L)cat.set('s:'+s,{k:'s:'+s,ty:'soi',e,ton,fe,cb:0,t,s,q:'',w,i});
return{cat,fetes,CONTACTS,OPERATIONS,VEDETTES,LEURRE,NOMS,NIVEAUX,CALME,IDEES}})();
if(typeof module!=='undefined')module.exports=LISTES;
