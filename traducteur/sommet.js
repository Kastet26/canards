/* Le traducteur en direct : tous les textes du jeu, partagés par l'écran et les téléphones. C'est le fichier à retoucher pour
   ajouter un pays, un invité, une consigne ou un mot imposé.

   Tout est inventé : aucun vrai pays, aucune vraie langue, aucune personne réelle. Les langues sont du charabia fabriqué syllabe par
   syllabe ; les drapeaux ne reprennent aucun drapeau existant. À garder ainsi : le site est public.

   Règles d'écriture :
   - INVITES : q = qui il est (sans majuscule, sans le pays : « ministre des Chaussettes dépareillées »), s = ce qu'il vient faire, à
     l'infinitif (« annoncer… »), h = la formule devant son nom (par défaut « Son Excellence »). L'écran écrit :
     « Son Excellence Borzig Kratchouk, ministre des Chaussettes dépareillées de la Zgorbie, prend la parole pour annoncer… ».
   - CONSIGNES : une action à faire en parlant, téléphone en main, sans danger et sans toucher personne ; à l'impératif, une ligne.
   - FINALS : la consigne de la dernière phrase, qui commence par « Termine ».
   - MOTS : un mot ou une expression de tous les jours, avec son article, que l'interprète devra placer. Ni marque, ni personne réelle. */

const typo=t=>String(t).replace(/'/g,'’').replace(/ ([?!:;»])/g,'\u202f$1').replace(/« /g,'«\u202f');
/* tirage au sort reproductible : la même graine donne la même suite (l'écran et les téléphones retrouvent le même nom, le même drapeau) */
function alea(graine){let a=(graine>>>0)||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- les pays et leurs langues ----------
   nom, de (« de la Zgorbie »), langue (« le zgorbe »), en (« en zgorbe »), conseil (comment la parler), exemple, bonjour,
   C = débuts de syllabe, V = voyelles, F = fins de syllabe (une fois sur trois), Z = fins de mot possibles, long = voyelles qui traînent,
   cris = ponctuation préférée, coul = trois couleurs du drapeau, motif et embleme = son dessin, hymne = [gamme, tempo, timbre],
   teinte = numéro de la couleur qui éclaire la salle (la première si rien n'est dit : à changer quand elle est jaune ou grise) */
const PAYS=[
 {nom:'la Zgorbie',de:'de la Zgorbie',langue:'le zgorbe',en:'en zgorbe',conseil:'Roule les R, fronce les sourcils, et finis tes mots d’un coup sec.',exemple:'Zgorblo kratchouk vonzga, brodzik !',bonjour:'Zbrodouk',
  C:['zg','kr','vl','br','tch','g','k','z','d','v','dr','gr'],V:['o','a','ou','i','o','a'],F:['k','tch','rg','sk','z','v'],Z:['ouk','ik','ov','zga','atch'],cris:'!.!',coul:['#7c1233','#39c0b0','#2b3340'],motif:'h',embleme:'eclair',hymne:['mineur',92,'cuivres']},
 {nom:'le Royaume de Loulilou',de:'du Royaume de Loulilou',langue:'le loulilien',en:'en loulilien',conseil:'Parle tout doux, tout rond, comme à un bébé chat qui dort.',exemple:'Loulimi nayou filoulou, mimiloula…',bonjour:'Louliyou',
  C:['l','m','n','y','f','l','m','w'],V:['ou','i','a','é','o','ou','i'],F:[],Z:['lou','mi','you','la','nou'],cris:'.….',coul:['#f08ab4','#fff3dc','#8a5ad0'],motif:'disque',embleme:'nuage',hymne:['majeur',76,'clochettes']},
 {nom:'les Îles Klaktok',de:'des Îles Klaktok',langue:'le klaktokien',en:'en klaktokien',conseil:'Sec et rapide, comme une machine à écrire très en colère.',exemple:'Klak tokipa tak ! Takotik pok pok !',bonjour:'Tak-tak',
  C:['k','t','p','kl','tr','k','t','pt'],V:['a','o','i','a','o'],F:['k','t','p','kt','k'],Z:['tok','tik','pak','kat'],cris:'!!!',coul:['#16161a','#2ec8c0','#f4f1ea'],motif:'chevron',embleme:'soleil',hymne:['penta',132,'cuivres']},
 {nom:'la République de Bloubie',de:'de la République de Bloubie',langue:'le bloubien',en:'en bloubien',conseil:'Comme si tu parlais sous l’eau, les joues bien gonflées.',exemple:'Bloub glougou ploubam bloblou, gloub.',bonjour:'Bloubloub',
  C:['bl','gl','b','p','m','pl','b','gl'],V:['ou','o','ou','a','o'],F:['b','m','b'],Z:['oub','oum','blou','glou'],cris:'...',coul:['#1a6fd0','#7fe0c8','#f4f1ea'],motif:'vagues',embleme:'bulles',hymne:['majeur',84,'orgue']},
 {nom:'le Grand-Duché de Schnoffelbourg',de:'du Grand-Duché de Schnoffelbourg',langue:'le schnoffelois',en:'en schnoffelois',conseil:'Très sérieux, très carré, la mâchoire en avant.',exemple:'Schnoffel pfütz grastrung holbich, jawoulp !',bonjour:'Grüpfel',
  C:['sch','pf','kn','str','f','h','gr','z','schn','v'],V:['o','e','u','i','ü','ö','a'],F:['ff','cht','ng','rg','tz','l','lp'],Z:['ung','ich','el','bourg','off'],cris:'!.!',coul:['#5a2a6a','#f0c8a0','#2f9aa0'],motif:'v',embleme:'engrenage',hymne:['majeur',104,'cuivres']},
 {nom:'la Sérénissime Pastafolie',de:'de la Sérénissime Pastafolie',langue:'le pastafolien',en:'en pastafolien',conseil:'Parle avec les mains, tout le temps, et chante un peu chaque mot.',exemple:'Pastafolo trambolini vermicheto, ma tchi tchi !',bonjour:'Tchaolino',
  C:['p','t','m','l','r','f','tch','v','b','tr'],V:['a','i','o','e','a','o'],F:['n','l','r'],Z:['ini','ello','issima','one','etti','ato'],cris:'!!.',coul:['#f2c230','#6a2a7a','#ef7a3a'],teinte:1,motif:'diag',embleme:'fourchette',hymne:['majeur',120,'mandoline']},
 {nom:'l’Archipel de Wakiwaki',de:'de l’Archipel de Wakiwaki',langue:'le wakiwakien',en:'en wakiwakien',conseil:'Chantant et souriant, en ondulant des bras comme une vague.',exemple:'Wakiwaki holomanou kipahé, aloumi wa !',bonjour:'Wakiwa',
  C:['w','k','h','m','n','l','p','w','k'],V:['a','i','o','ou','é','a','i'],F:[],Z:['ki','nou','hé','wa','lani'],cris:'!..',coul:['#f08a24','#1fb5c9','#f4f1ea'],teinte:1,motif:'vagues',embleme:'poisson',hymne:['penta',96,'clochettes']},
 {nom:'le Marquisat de Froufrou',de:'du Marquisat de Froufrou',langue:'le froufroutien',en:'en froufroutien',conseil:'Très snob : le petit doigt en l’air et le nez au plafond.',exemple:'Froufrou jeumanchon proutillon, zeuzeu, n’est-chou pas ?',bonjour:'Bonjouille',
  C:['fr','pr','ch','j','z','m','l','fl','tr'],V:['ou','an','on','in','u','eu','oi','é'],F:[],Z:['illon','ouche','ette','ouille','eau'],cris:'..?',coul:['#b48ae0','#e0b040','#fff8ea'],motif:'bord',embleme:'couronne',hymne:['majeur',88,'clavecin']},
 {nom:'la Fédération de Gromlok',de:'de la Fédération de Gromlok',langue:'le gromlokien',en:'en gromlokien',conseil:'Voix très grave, mots courts, et un coup de poing dans l’air à chaque phrase.',exemple:'Grom lok brouga. Hou ! Drak mogor.',bonjour:'Groumf',
  C:['gr','br','g','m','r','dr','h','kr','b'],V:['o','ou','a','u','o'],F:['k','g','m','rg','kh','mf'],Z:['ok','oug','ar','oum'],cris:'.!.',coul:['#5a3a22','#e8611c','#9a9a9a'],motif:'montagnes',embleme:'montagnes',hymne:['mineur',72,'tambours']},
 {nom:'le Royaume de Pioupiou',de:'du Royaume de Pioupiou',langue:'le pioupiou',en:'en pioupiou',conseil:'Voix très aiguë, très vite, comme un moineau pressé.',exemple:'Tsipi tsitsu pitchi fui ! Tsui tsui tsipitsé !',bonjour:'Tsipitsi',
  C:['ts','p','t','tch','s','f','pf','ts','p'],V:['i','u','é','ui','i','i'],F:[],Z:['tsi','pi','fui','tsé'],cris:'!!?',coul:['#ffd83a','#3aa0e0','#fff8ea'],teinte:1,motif:'disque',embleme:'oiseau',hymne:['majeur',150,'clochettes']},
 {nom:'le Duché de Moumou-la-Lente',de:'du Duché de Moumou-la-Lente',langue:'le moumou',en:'en moumou',conseil:'Trèèès lentement, comme une limace fatiguée qui vient de manger.',exemple:'Mooouuu… naaan… meumon… mouuu.',bonjour:'Moooou',
  C:['m','n','m','l','n','m'],V:['ou','on','an','eu','o','a'],F:[],Z:['ou','on','meu'],long:1,cris:'………',coul:['#6a8a3a','#e8dcc0','#5a4630'],motif:'h',embleme:'escargot',hymne:['majeur',56,'orgue']},
 {nom:'les Cantons de Yodeli',de:'des Cantons de Yodeli',langue:'le yodelien',en:'en yodelien',conseil:'En chantant, la voix qui monte et qui descend comme une montagne.',exemple:'Yodeli holaridou, layo layi, dilodi ho !',bonjour:'Holaliyo',
  C:['y','l','d','h','r','l','y','dl'],V:['o','a','i','é','ou','o','i'],F:[],Z:['di','yo','lou','hi','ridou'],cris:'!.!',coul:['#5ab0e0','#f4f1ea','#7a4a2a'],motif:'montagnes',embleme:'cloche',hymne:['majeur',112,'clochettes']},
 {nom:'la Zone libre de Bzzit',de:'de la Zone libre de Bzzit',langue:'le bzzitien',en:'en bzzitien',conseil:'Sans aucune émotion, comme un robot dont la pile est presque vide.',exemple:'Bzzit zavri dzédzé tizz. Vrrizz bip azdé.',bonjour:'Bzip',
  C:['bz','z','vr','dz','t','z','b','zz'],V:['i','é','a','i','é'],F:['zz','p','t','z'],Z:['izz','bip','zdé','vri'],cris:'...',coul:['#4a5460','#7af03a','#141418'],teinte:1,motif:'v',embleme:'engrenage',hymne:['penta',118,'orgue']},
 {nom:'la Principauté d’Oulala',de:'de la Principauté d’Oulala',langue:'l’oulalien',en:'en oulalien',conseil:'Tout t’étonne : chaque mot est une exclamation, les yeux grands ouverts.',exemple:'Oulala ! Ayayou hopala, ouille ouille ! Ohoho !',bonjour:'Ohoho',
  C:['','h','y','l','p','','w','h'],V:['ou','a','o','aï','é','oh','ay'],F:[],Z:['la','yaï','ho','ouille','pala'],cris:'!!!',coul:['#e84a8a','#f2c230','#2a1a4a'],motif:'chevron',embleme:'coeur',hymne:['majeur',126,'mandoline']}];

/* ---------- fabrique de mots ---------- */
function syllabe(P,r,fin){const c=P.C[r()*P.C.length|0];let v=P.V[r()*P.V.length|0];if(P.long)v=v[0].repeat(2+(r()*3|0))+v.slice(1);
  /* une fin de mot toute faite : si elle commence par une voyelle, on lui donne une seule consonne d'appui */
  if(fin&&P.Z.length&&r()<.45){const z=P.Z[r()*P.Z.length|0];return(/^[aeiouyéèöüï]/i.test(z)?c.charAt(0):'')+z}
  return c+v+(P.F.length&&r()<(fin?.5:.22)?P.F[r()*P.F.length|0]:'')}
/* le hasard des syllabes peut tomber sur un gros mot ou un mot bête : on le refuse (l'écran est regardé par toute la famille) */
const grossier=m=>/kaka|caca|pipi|zizi|kiki|kuku|cucu|kon|con$|^con|bit|pet|put|nik|niq|merd|sex|anu|peni|vagi|salo|salau|suc|chi[ée]|kul|cul|fuk|fuc|shit|dik|cock|nazi|n[eèé]gr|pd|tap[ei]t|gouin|encul|bord[eè]l|foutr|kek[ée]t|zob|teub|nichon|schizo|debil|mongol|gogol|viol|hitl|juif|arab|bougn|youp|bico|bambou|chinto|niak|pouf|trisom|autis|suicid|drog|cocain|heroin|tue|mort|tutsi|hutu|kanak|maori|zoulou|zulu|inuit|papou|peul|bant[ou]|kurd|sioux|apach|aztek|maya|in[ck]a|hopi|navajo|tamoul|tamil|lapon|roma|gitan|tzigan|yanki|boch|rital|polak|alla|jesu|islam|satan|boud[ad]|yahv|koran|tora/.test(String(m).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
function mot(P,r,n){for(let e=0;;e++){let m='';for(let i=0;i<n;i++)m+=syllabe(P,r,i===n-1&&n>1);if(e>30||!grossier(m))return m}}
const maj=m=>m.charAt(0).toUpperCase()+m.slice(1);
/* le nom de l'invité : un prénom et un nom dans la langue du pays */
function nomInvite(P,r){return maj(mot(P,r,2))+' '+maj(mot(P,r,2+(r()<.4?1:0)))}

/* ---------- les invités : qui ils sont, ce qu'ils viennent faire ---------- */
const INVITES=[
 {q:'ministre des Chaussettes dépareillées',s:'annoncer une réforme historique du tiroir à chaussettes'},
 {q:'ambassadeur extraordinaire',s:'présenter ses excuses officielles après avoir fini tout le buffet'},
 {q:'ministre du Lundi matin',s:'proposer de supprimer définitivement le lundi matin'},
 {h:'Sa Majesté',q:'souverain bien-aimé',s:'déclarer la guerre aux moustiques, et à eux seuls'},
 {q:'ministre des Transports lents',s:'inaugurer la première ligne d’escargots à grande vitesse'},
 {q:'présidente à vie du Comité des fêtes',s:'dévoiler le programme de la fête nationale, qui dure trois semaines'},
 {q:'ministre de la Météo',s:'s’excuser pour le temps qu’il a fait cette année'},
 {q:'secrétaire d’État aux Doudous perdus',s:'lancer un avis de recherche mondial pour un lapin en peluche'},
 {q:'ministre des Finances',s:'expliquer où est passé l’argent du pays (il ne sait pas)'},
 {q:'grand chambellan',s:'annoncer le mariage du prince avec une championne de curling'},
 {q:'ministre de la Sieste',s:'présenter la loi qui rend la sieste obligatoire'},
 {q:'porte-parole du gouvernement',s:'démentir la rumeur selon laquelle le président serait trois enfants cachés dans un grand manteau'},
 {q:'ministre du Fromage',s:'réclamer l’entrée de son fromage national au patrimoine mondial, malgré l’odeur'},
 {q:'maire de la capitale',s:'inaugurer le tout premier rond-point du pays'},
 {q:'ministre des Sports',s:'présenter la candidature de son pays aux Jeux olympiques de cache-cache'},
 {q:'ministre de la Défense',s:'révéler l’arme secrète du pays : une mamie très en colère'},
 {q:'ministre de l’Éducation',s:'annoncer que les devoirs seront désormais faits par les parents'},
 {q:'ministre des Animaux de compagnie',s:'donner le droit de vote aux chats'},
 {q:'chef du protocole',s:'expliquer les quatorze étapes obligatoires pour dire bonjour dans son pays'},
 {q:'ministre du Tourisme',s:'vanter les charmes de son pays, où il pleut trois cent soixante jours par an'},
 {q:'ministre de l’Élégance',s:'interdire le port de la chaussette dans la sandale'},
 {q:'ministre des Embouteillages',s:'se féliciter du plus long bouchon de l’histoire du pays'},
 {q:'ministre de la Bonne Humeur',s:'annoncer une très mauvaise nouvelle avec le sourire'},
 {q:'ministre des Affaires étranges',s:'faire le point sur le triangle des chaussettes disparues'},
 {h:'Le professeur',q:'prix Nobel de bricolage',s:'présenter son invention : le parapluie pour chaussures'},
 {h:'La professeure',q:'spécialiste mondiale des licornes',s:'annoncer qu’elle a enfin trouvé une licorne (c’était un poney)'},
 {h:'Le docteur',q:'chercheur en sciences du canapé',s:'révéler où disparaissent les télécommandes'},
 {h:'Le commandant',q:'premier astronaute du pays',s:'raconter son retour de la Lune, où il avait oublié ses clés'},
 {h:'L’explorateur',q:'découvreur officiel',s:'décrire l’animal inconnu qu’il a trouvé dans son jardin'},
 {h:'L’ingénieur',q:'inventeur de génie',s:'faire la démonstration de la première machine à plier les draps-housses'},
 {h:'La professeure',q:'archéologue en chef',s:'présenter un objet très ancien retrouvé sous un canapé'},
 {h:'Le professeur',q:'plus grand savant du pays',s:'expliquer simplement pourquoi le ciel est bleu (il improvise)'},
 {h:'Le docteur',q:'météorologue en chef',s:'donner ses prévisions pour les cent prochaines années'},
 {h:'Le docteur',q:'vétérinaire de la cour',s:'donner des nouvelles du poisson rouge national'},
 {h:'Le professeur',q:'expert en politesse',s:'démontrer la bonne façon d’éternuer en public'},
 {h:'Chef',q:'cuisinier triplement étoilé',s:'livrer enfin la recette secrète du plat national'},
 {h:'Maître',q:'grand couturier',s:'présenter sa collection d’hiver, entièrement tricotée par sa grand-mère'},
 {h:'Madame',q:'poétesse nationale',s:'réciter son plus beau poème d’amour, dédié à un radiateur'},
 {h:'Coach',q:'entraîneur de l’équipe nationale',s:'commenter la défaite de son équipe, quarante-sept à zéro'},
 {h:'Madame',q:'championne du monde de sieste',s:'livrer les secrets de son entraînement'},
 {h:'Maestro',q:'chef de l’orchestre national',s:'expliquer pourquoi l’hymne du pays dure quatre heures'},
 {h:'Maître',q:'artiste contemporain',s:'présenter son chef-d’œuvre : un mur blanc, vendu très cher'},
 {h:'Monsieur',q:'champion de lancer de pantoufle',s:'remercier sa maman après sa médaille d’or'},
 {h:'Monsieur',q:'cinéaste',s:'résumer son film de neuf heures sur la vie d’un caillou'},
 {h:'Monsieur',q:'dresseur d’escargots de course',s:'présenter son champion avant la grande finale'},
 {h:'Madame',q:'critique gastronomique',s:'donner son avis, sans pitié, sur le buffet de ce soir'},
 {h:'Monsieur',q:'commentateur sportif',s:'commenter en direct la finale mondiale de course en sac'},
 {h:'Le grand',q:'magicien officiel de la cour',s:'expliquer le tour qui a fait disparaître le premier ministre'},
 {h:'Madame',q:'professeure de danse',s:'enseigner les trois pas de la danse nationale'},
 {h:'Le commandant',q:'pilote de ligne',s:'donner les consignes de sécurité avant le décollage'},
 {h:'Madame',q:'guide du musée national',s:'présenter le trésor du musée : un tableau accroché à l’envers'},
 {h:'Monsieur',q:'présentateur météo',s:'annoncer une pluie de grenouilles pour demain matin'},
 {h:'Madame',q:'agente immobilière',s:'faire visiter un château hanté « plein de charme »'},
 {h:'Monsieur',q:'vendeur de téléachat',s:'présenter l’éplucheur de bananes électrique'},
 {h:'Maître',q:'professeur de yoga',s:'guider une séance de relaxation (il est très stressé)'},
 {h:'Monsieur',q:'moniteur d’auto-école',s:'expliquer comment faire un créneau avec un tracteur'},
 {h:'Le grand',q:'distributeur officiel de cadeaux',s:'justifier son retard de livraison de cette année'},
 {h:'Madame',q:'voyante du gouvernement',s:'révéler ce qui attend chaque personne de cette pièce'},
 {h:'Monsieur',q:'coiffeur de la reine',s:'décrire la nouvelle coupe de cheveux obligatoire'},
 {h:'L’ingénieur',q:'auteur de notices',s:'expliquer comment monter une armoire en kit de six cents pièces'},
 {h:'Madame',q:'doyenne du pays, cent quatorze ans',s:'donner le secret de sa longévité'},
 {h:'Monsieur',q:'gardien de phare',s:'raconter la nuit où il a vu un monstre marin (c’était son beau-frère)'},
 {h:'Le capitaine',q:'chef des pompiers',s:'raconter le sauvetage d’un chat qui ne voulait pas descendre'},
 {h:'Le capitaine',q:'capitaine de l’équipe de pétanque sur glace',s:'présenter ce sport encore trop méconnu'},
 {h:'Monsieur',q:'jardinier en chef du palais',s:'pleurer la disparition de sa courgette géante'},
 {h:'Le docteur',q:'dentiste de la couronne',s:'mettre le monde en garde contre les caramels mous'},
 {h:'Monsieur',q:'seul facteur du pays',s:'s’excuser pour le courrier livré avec deux ans de retard'},
 {h:'Madame',q:'directrice du zoo',s:'annoncer l’évasion d’un pingouin et appeler au calme'},
 {h:'Monsieur',q:'champion d’échecs',s:'expliquer pourquoi il a mangé sa propre reine'},
 {h:'Madame',q:'inspectrice des vacances',s:'rappeler les règles du château de sable réglementaire'},
 {h:'Monsieur',q:'témoin numéro un',s:'décrire la soucoupe volante qui s’est garée sur sa place de parking'},
 {h:'Le grand',q:'sage de la montagne',s:'répondre enfin à la question : « c’est quand qu’on arrive ? »'}];

/* ---------- les consignes secrètes de l'orateur ---------- */
const CONSIGNES=[
 'Fâche-toi tout rouge et montre la porte.','Éclate en sanglots au milieu de ta phrase.','Fais soudain une déclaration d’amour à ton interprète.','Chuchote comme si tu révélais un secret d’État.',
 'Parle comme si tu avais très, très peur du plafond.','Bombe le torse : quelle fierté, ce discours !','Fais la grimace, comme si ça sentait très mauvais.','Retiens un fou rire que tu essaies de cacher.',
 'Quelle fatigue : bâille entre chaque mot.','Deviens soupçonneux : dévisage quelqu’un dans le public.','Croise les bras et boude, comme après une grosse vexation.','Parle comme si tu annonçais une catastrophe.',
 'Pleure d’émotion devant ta propre beauté.','Le temps presse : regarde ta montre sans arrêt.','Supplie le public, presque à genoux.','Sois ravi, mais vraiment ravi, de tout ce que tu dis.',
 'Mime que tu épluches une banane, très lentement.','Montre trois fois ton coude, avec insistance.','Fais comme si tu tenais un bébé dans tes bras.','Mime un oiseau qui s’envole.',
 'Compte jusqu’à cinq sur tes doigts, en te trompant.','Dessine un grand cercle dans l’air, puis écrase-le.','Mime que tu conduis un bus dans un virage serré.','Désigne quelqu’un du public comme le coupable.',
 'Fais semblant de nager.','Mime une énorme moustache, puis un chapeau.','Fais une révérence après chaque mot important.','Tape du poing sur un pupitre imaginaire.',
 'Montre le plafond, puis le sol, puis ton nez.','Mime que tu manges des spaghettis brûlants.','Salue la foule comme une reine, d’une main molle.','Fais trois petits pas de danse au milieu de ta phrase.',
 'Gratte-toi partout, comme si tu avais des puces.','Mime un coup de téléphone urgent.','Fais semblant de tirer une corde très lourde.','Envoie des baisers au public.',
 'Montre quelque chose de minuscule entre deux doigts.','Montre quelque chose d’immense avec les bras.','Marche sur place, comme un soldat.','Cache-toi derrière ta main, puis réapparais.',
 'Applaudis-toi toi-même.','Montre tes muscles.','Fais semblant d’éternuer trois fois.','Tiens-toi sur un pied jusqu’à la fin de ta phrase.',
 'Regarde sous une table imaginaire.','Fais le geste de signer un énorme chèque.','Mime que tu repasses une chemise.','Fais semblant de te recoiffer dans un miroir.',
 'Montre ton genou comme une preuve.','Mime une partie de pêche, et une belle prise.','Dirige un orchestre invisible.','Fais comme si le sol était brûlant.',
 'Parle de plus en plus vite, jusqu’à t’emmêler.','Parle au ralenti, comme une cassette fatiguée.','Chante ta phrase comme à l’opéra.','Finis chaque mot par un petit cri aigu.',
 'Fais une très longue pause… au milieu d’un mot.','Répète cinq fois le même mot, de plus en plus fort.','Dis toute ta phrase sans respirer.','Commence d’une voix très grave, finis très aigu.',
 'Dis une seule syllabe, puis savoure un long silence.','Imite une poule au milieu de ta phrase.','Pose une question, et attends la réponse du public.','Dis un seul mot, mais avec énormément d’émotion.',
 'Fais une phrase interminable, sans t’arrêter.','Tousse, puis recommence ta phrase depuis le début.','Glisse un vrai mot au milieu, bien reconnaissable : « parking ».','Glisse un vrai mot au milieu, bien reconnaissable : « croissant ».',
 'Glisse un vrai mot au milieu, bien reconnaissable : « week-end ».','Épelle un mot, lettre par lettre, dans ta langue.','Fais l’écho : répète la fin de chaque mot.','Parle comme un présentateur de journal télévisé.',
 'Parle comme si tu lisais une liste de courses.','Rime : fais finir tous tes mots par le même son.','Chuchote, puis hurle le dernier mot.','Parle en regardant fixement une seule personne.'];
const FINALS=[
 'Termine par un cri de victoire, les bras en l’air.','Termine en t’endormant debout.','Termine en chantant l’hymne de ton pays.','Termine par une révérence interminable.',
 'Termine en quittant la scène en boudant… puis reviens saluer.','Termine en serrant la main de ton interprète, très longtemps.','Termine par un seul mot, chuchoté.','Termine en pleurant de joie.',
 'Termine en lançant des fleurs imaginaires au public.','Termine par une minute de silence… de cinq secondes.','Termine en faisant jurer le public, main levée.','Termine par un grand rire de méchant de film.',
 'Termine en faisant applaudir ton interprète.','Termine en envoyant un baiser à chaque personne.','Termine en répétant trois fois ta dernière phrase.','Termine en te figeant comme une statue.'];

/* ---------- les mots imposés à l'interprète ---------- */
const MOTS=['une raclette','mon beau-frère','une tondeuse à gazon','un slip de bain','un cornichon','ma belle-mère','un camping-car','des chaussettes mouillées','le périphérique','une pantoufle','un flamant rose','une fondue savoyarde',
 'le code Wi-Fi','un nain de jardin','une trottinette','la machine à laver','un saucisson','le contrôle technique','une licorne','un pot de moutarde','une brosse à dents','un hamster','le karaoké','une crêpe au sucre',
 'la salle polyvalente','un ticket de caisse','un rond-point','une perruque','du papier bulle','la déclaration d’impôts','un trampoline','le chat de la voisine','des moules-frites','un parapluie cassé','la galette des rois','un télésiège',
 'une paire de tongs','un yaourt périmé','la télécommande','un caniche','un bigoudi','une boule à facettes','un escabeau','de la compote','un château gonflable','mon pyjama','une endive','un plombier',
 'la pétanque','un sèche-cheveux','le clignotant','une doudoune','un lama','la vinaigrette','un bonhomme de neige','le covoiturage','une chorale','un dentier','une choucroute','un pédalo',
 'le vide-grenier','une moustache','un kiwi','la gym douce','un grille-pain','un concombre','une caravane','un pigeon','une tartiflette','un rouleau de scotch','le loto du village','une bouillotte',
 'un hérisson','de la purée','un hula-hoop','mon dentiste','une méduse','un tabouret','la brocante','un accordéon','le barbecue','une limace','des cotillons','un poney',
 'le maillot jaune','une serpillière','un ouvre-boîte','tante Monique','un tracteur','un jacuzzi','une saucisse','un sifflet','de la crème solaire','une guimauve','le sapin de Noël','une guirlande',
 'un renne','la bûche glacée','une boîte en plastique','le micro-ondes','une banane','un cactus','la piscine municipale','un sous-marin','le fromage qui pue','une cornemuse','un dinosaure','la poubelle jaune',
 'un pingouin','le lave-vaisselle','une gaufre','un trombone','la sieste','mon doudou','le bouton de l’ascenseur','une cacahuète','un glaçon','la cantine','un escargot','un ukulélé',
 'une marmotte','un bidet','de la confiture','un chewing-gum','le voisin du dessus','une échelle','un bretzel','le manège','une brouette','un perroquet','le hoquet','une ampoule',
 'un coton-tige','la notice','un parachute','le podium','une omelette','un baby-foot','la plancha','un klaxon','une bétonnière','un bigorneau','ma mamie','un pompon',
 'le cousin Kévin','une quiche','un tournevis','la fanfare','un ravioli','un gilet sans manches','une cabane','un moustique','la kermesse','le karaté','une friteuse','un zèbre',
 'la pelouse','mon nombril','le dos crawlé','une coquille Saint-Jacques','l’apéro','ma belle-sœur','un chausson aux pommes','le GPS','une couette','un yéti','la moquette','un aspirateur',
 'le camembert','un pot de fleurs','la marche arrière','un château de sable','une fourchette','le dernier étage','un coup de soleil','la file d’attente','un nœud papillon','une valise à roulettes','le pain grillé','un jour férié'];

/* ---------- pour aider l'interprète à se lancer ---------- */
const AMORCES=['Ce qui signifie, mot pour mot :…','Littéralement :…','En d’autres termes…','Je traduis fidèlement :…','Petite précision culturelle :…','C’est un proverbe de son pays :…',
 'Ce geste, dans son pays, veut dire que…','Point essentiel du discours :…','Avec beaucoup d’émotion, on nous dit que…','On me demande solennellement de vous dire que…','Un rappel, non sans fierté :…','Je précise, à la demande de la délégation, que…'];
const ASTUCES_INTERPRETE=['Traduis phrase par phrase, avec le plus grand sérieux.','Explique aussi les gestes : rien n’est dû au hasard.','Un mot t’est imposé à chaque phrase : place-le, l’air de rien.','Tu ne ris jamais : c’est ton métier.'];
const ASTUCES_ORATEUR=['Pas un seul vrai mot : tout est inventé.','Des phrases courtes, puis tu touches le bouton : ton interprète traduit.','Une consigne secrète t’attend à chaque phrase : joue-la à fond.','Parle dans ton téléphone, comme dans un micro.'];

/* ---------- le journal du soir ---------- */
/* {mot} le mot imposé, {MOT} en capitales, {nom} l'invité, {qui} son titre, {de} « de la Zgorbie », {pays}, {interp} le prénom de l'interprète, {orateur} */
const TITRES_MOT=['« {MOT} » : le mot qui fait trembler le sommet','Stupeur au sommet : {nom} évoque « {mot} » en pleine déclaration','« {MOT} » : la traduction qui inquiète le monde entier','Exclusif : ce que {nom} a vraiment dit à propos de « {mot} »',
 'Affaire « {mot} » : {pays} exige des explications','« {MOT} » : notre interprète {interp} assure avoir « tout traduit fidèlement »','Le monde retient son souffle après la phrase sur « {mot} »','« {MOT} » : incident diplomatique ou simple malentendu ?'];
const TITRES_SANS=['Incident diplomatique : que voulait vraiment dire {nom} ?','Notre interprète {interp} l’assure : « j’ai tout traduit fidèlement »','Déclaration fracassante {de} : le monde s’interroge','Sommet : la phrase que personne n’a comprise, sauf {interp}'];
const BANDEAU=['BOURSE : le cours de la raclette s’envole','MÉTÉO : un temps de saison, sauf imprévu','SPORT : match nul entre deux équipes qui ne voulaient pas gagner','CULTURE : le film sur la vie d’un caillou déçoit les cailloux',
 'INSOLITE : il retrouve sa télécommande, elle était dans sa main','SOCIÉTÉ : les chats réclament une deuxième sieste','TRANSPORTS : l’escargot de 8 h 12 est annoncé avec trois jours de retard','SCIENCE : le lundi matin serait « évitable », selon une étude',
 'CUISINE : la recette du plat national reste introuvable','SOMMET : le buffet a été entièrement fini, une enquête est ouverte','JARDIN : la courgette géante n’a toujours pas été retrouvée','ZOO : le pingouin en fuite aurait été aperçu à la piscine municipale',
 'ÉCONOMIE : le prix de la chaussette seule atteint des sommets','DERNIÈRE MINUTE : il ne se passe rien, nos équipes sont sur place'];

/* ---------- la fin de séance ---------- */
const GAGES=['Souhaite une bonne soirée à chaque invité, dans une langue inventée différente.','Commande ton prochain verre uniquement en langue inventée, avec les gestes.','Présente la météo de demain dans la langue de ton choix… inventée.','Chante « Joyeux anniversaire » en zgorbe, très solennellement.',
 'Fais un compliment à chaque personne de la pièce, en chuchotant en loulilien.','Jusqu’au prochain jeu, termine toutes tes phrases par « …selon mon interprète ».','Raconte ta journée en trente secondes, sans un seul vrai mot.','Fais deviner un film à la salle, en ne parlant qu’une langue inventée.',
 'Demande l’heure à trois personnes, dans trois langues inventées.','Fais un discours de remerciement de vingt secondes… à ta chaise.','Imite un GPS étranger pendant qu’un invité traverse la pièce.','Dis « je vous aime » à la salle dans cinq langues inventées, la main sur le cœur.',
 'Traduis en gestes, très sérieusement, la prochaine phrase que dira ton voisin.','Annonce le prochain jeu comme un grand chef d’État, en gromlokien.'];
const PRIX={orateur:['Le Micro d’or','meilleur discours'],interprete:['Le Casque d’or','meilleure traduction'],moulin:['Le Moulin à paroles','la plus longue traduction'],eclair:['L’Éclair','la phrase la plus courte'],mot:['Le Mot de la soirée','le mot imposé du moment culte'],invention:['Le Grand Inventeur','la traduction la plus généreuse']};
