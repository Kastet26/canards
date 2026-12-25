/* Le karaoké des bruitages : les films muets, leurs bruitages et leurs dialogues.

   Chaque film est une scène originale d'une demi-minute. On y trouve :
   - voix : les personnages à doubler (effet : traitement de la voix à la projection, voir son.js) ;
   - pistes et bruits : les bruitages, regroupés par piste (une piste = un bruiteur) ; t = instant, d = durée, n = ce qu'affiche la bande,
     a = le conseil donné au bruiteur sur son téléphone ;
   - repliques : les moments où un personnage parle (t, d, q = qui) ;
   - textes : plusieurs dialogues pour la même scène (une ligne par réplique, dans l'ordre). La version libre n'en affiche aucun.
   L'animation de chaque film est dans film.js (même clé). Pour ajouter un dialogue : une entrée de plus dans textes, c'est tout. */
const FILMS_BASE=[
{cle:'neige',titre:'Nuit de Noël au jardin',duree:28.6,lieu:'Un jardin, la nuit de Noël',
 voix:{A:{nom:'Gaspard',qui:'le grand, au chapeau',effet:'dehors'},B:{nom:'Bouboule',qui:'le rond, à la casserole',effet:'dehors'}},
 pistes:{vent:{nom:'Le vent et la neige'},oiseau:{nom:'L’oiseau'},chocs:{nom:'Les chocs'}},
 bruits:[
  {t:.3,d:2.3,p:'vent',n:'Vent glacé',a:'Souffle fort dans le micro : « fffouuuu »'},
  {t:8.4,d:1.2,p:'oiseau',n:'Battement d’ailes',a:'« Frrr frrr frrr », ou agite une feuille de papier'},
  {t:9.9,d:1.2,p:'oiseau',n:'TOC TOC TOC sur la casserole',a:'Trois coups : tape sur un verre ou fais « toc toc toc »'},
  {t:13.8,d:1.1,p:'oiseau',n:'Cui-cui',a:'Siffle ou pépie : « cui cui cui »'},
  {t:16.6,d:1.1,p:'chocs',n:'ATCHOUM !',a:'Un éternuement énorme'},
  {t:17.9,d:.8,p:'chocs',n:'Chapeau qui tombe',a:'« Pof » : tape dans tes mains, une fois'},
  {t:21.2,d:1.1,p:'vent',n:'Neige qui glisse',a:'« Chhhhhh », de plus en plus fort'},
  {t:22.4,d:.9,p:'vent',n:'FLOUMP !',a:'Un gros « BLOUF » bien sourd'}],
 repliques:[{t:2.9,d:2.6,q:'A'},{t:5.8,d:2.3,q:'B'},{t:11.3,d:2.3,q:'B'},{t:15,d:1.5,q:'A'},{t:18.9,d:2.1,q:'B'},{t:23.6,d:1.8,q:'B'},{t:25.7,d:2.3,q:'A'}],
 textes:[
  {n:'Froid aux pieds',l:['Quel froid ! Je ne sens plus mes pieds.','Normal. Tu n’as pas de pieds.','Hé ! Ma tête n’est pas une cloche !','Ne bouge pas… ça chatouille…','Ha ha ha ! Ton beau chapeau !','Mmmf ! Mmmf mmmf !','Pardon ? Articule, je ne comprends rien.']},
  {n:'Le grand amour',l:['Ginette, il faut que je te dise…','Je sais, Roger. Tu fonds pour moi.','Entrez ! C’est ouvert !','Attends… mon nez me gratte…','Ha ha ! Tu as perdu la tête ?','Mmmf ! Mmmmf !','Moi aussi je t’aime, Ginette.']},
  {n:'Agents secrets',l:['Agent Flocon au rapport. Rien à signaler.','Chut ! On nous observe depuis la maison.','Alerte ! On frappe à mon casque !','Chut… un espion à plumes…','Ha ha ! Ton déguisement est tombé !','Mmmf ! Mmmf mmf !','Message brouillé. Terminé.']},
  {n:'Le régime',l:['Tu as encore grossi, Bouboule.','C’est pas du gras. C’est de la neige.','Occupé ! Revenez plus tard !','A… a… attention…','Ha ha ! À tes souhaits, le chauve !','Mmmf ! Mmmf mmf !','Tiens. Encore deux kilos de pris.']},
  {n:'La météo',l:['Flash météo : demain, grand soleil.','Du soleil ?! On est fichus !','Qui c’est ? Le facteur ?','Chut… un courant d’air…','Ha ha ! Tempête sur la capitale !','Mmmf ! Mmmf !','Et chez Bouboule : avalanche.']},
  {n:'Chez le coiffeur',l:['Alors, ma nouvelle coupe ? Sois franc.','Franchement ? On dirait une cheminée.','Aïe ! Pas sur la tête !','Ne ris pas… ça me… ça me…','Ha ha ! La coupe s’est envolée !','Mmmf ! Mmmmf !','Toi, par contre : très joli bonnet.']},
  {n:'Le voleur de carottes',l:['Rends-moi mon nez. Je sais que c’est toi.','J’ai rien mangé. Promis. Burp.','Y a personne ! Je suis une casserole !','Oh non… il a vu ma carotte…','Ha ha ! Il préfère les chapeaux !','Mmmf ! Mmmf mmf !','Bien fait. La neige venge les carottes.']}]},

{cle:'grenier',titre:'L’école des fantômes',duree:28.6,lieu:'Le grenier d’un vieux manoir',
 voix:{P:{nom:'Le professeur',qui:'le grand fantôme',effet:'caveGrave'},E:{nom:'L’élève',qui:'le petit fantôme',effet:'caveAigu'}},
 pistes:{orage:{nom:'L’orage et les courants d’air'},maison:{nom:'La vieille maison'},casse:{nom:'La casse et la souris'}},
 bruits:[
  {t:.3,d:1.3,p:'orage',n:'TONNERRE',a:'« BRRRROUM », en grondant du fond de la gorge'},
  {t:1.8,d:1.4,p:'maison',n:'Porte qui grince',a:'« Iiiiiiiik », lentement'},
  {t:10,d:1.6,p:'maison',n:'COUCOU ! COUCOU !',a:'Deux fois : « coucou, coucou »'},
  {t:13.3,d:1.3,p:'casse',n:'Vase qui se casse',a:'« CRAC, cling cling » : secoue des clés ou des couverts'},
  {t:17.2,d:1.4,p:'casse',n:'Petits pas de souris',a:'Tapote très vite avec tes ongles sur le téléphone'},
  {t:20.6,d:1.2,p:'orage',n:'FIOUUU à travers le mur',a:'« Fiouuuuu », un sifflement qui s’éloigne'},
  {t:24.8,d:1,p:'casse',n:'Couic !',a:'Un tout petit « couic » aigu'}],
 repliques:[{t:3.4,d:2.6,q:'P'},{t:6.3,d:1.2,q:'E'},{t:7.8,d:2,q:'P'},{t:11.9,d:1.2,q:'E'},{t:14.9,d:2.1,q:'P'},{t:18.8,d:1.7,q:'P'},{t:22.1,d:2.5,q:'E'},{t:26.1,d:1.5,q:'E'}],
 textes:[
  {n:'La leçon',l:['Leçon numéro un : faire peur. Répète : BOUH !','… Bouh ?','Plus fort ! Avec le ventre !','BOUH !','Bravo. Tu rembourseras le vase.','AAAH ! Une souris !','Professeur ? C’est vous qui avez peur ?','… Bouh.']},
  {n:'L’entretien d’embauche',l:['Bienvenue chez Frisson et Fils. Votre cri ?','Euh… coucou ?','Non ! On veut de la terreur !','BOUH !','Pas mal. Le vase, c’est sur ta paie.','AU SECOURS ! Une bête féroce !','Patron ? Alors, je suis engagé ?','… Bouh.']},
  {n:'Tel père, tel fils',l:['Mon fils, un jour ce grenier sera à toi.','Bof. Y a pas de wifi.','Un fantôme, ça hante ! Montre-moi !','BOUH !','Voilà ! Dommage pour le vase de mamie.','MAMAN ! Une souris !','Papa ? Tu es passé à travers le mur ?','… Bouh.']},
  {n:'Le télé-crochet',l:['Bienvenue à « Fantôme Academy ». Chante !','Euh… la la la ?','On s’endort ! Réveille le public !','LA LA LAAA !','Quelle voix ! Même le vase a craqué.','AAAH ! Un fan ! Sécurité !','Alors ? Je passe au deuxième tour ?','… La la.']},
  {n:'Le permis de hanter',l:['Examen du permis de hanter. Démarrez.','Euh… hou hou ?','Vous calez ! Mettez les gaz !','HOUUUU !','Vase renversé : moins quatre points.','AAAH ! Freinez ! Une souris !','Monsieur ? Je l’ai, mon permis ?','… Hou hou.']},
  {n:'Le coach',l:['Allez ! Séance de sport. On souffle !','Pfff… déjà ?','On pousse ! On donne tout !','HAAAA !','Pas mal. Le vase, c’était l’haltère ?','AAAH ! Un fauve ! Fuyez !','Coach ? L’échauffement est fini ?','… Pfff.']},
  {n:'Les voisins',l:['Chut ! Les voisins dorment en dessous.','D’accord… chut.','Mais non ! On doit les réveiller !','DEBOUT !','Parfait. Ils vont adorer le vase.','AAAH ! Leur souris de garde !','Chef ? On réveille aussi les murs ?','… Chut.']}]},

{cle:'espace',titre:'Panne dans l’espace',duree:28.6,lieu:'En orbite, devant la station',
 voix:{C:{nom:'La commandante',qui:'à gauche, près de la porte',effet:'radio'},M:{nom:'Le mécano',qui:'à droite, avec la clé',effet:'radio'}},
 pistes:{radio:{nom:'La radio et l’alarme'},outils:{nom:'Les outils et la porte'},gaz:{nom:'La fuite et la soucoupe'}},
 bruits:[
  {t:.2,d:1.2,p:'radio',n:'Bip radio',a:'« Bip… bip »'},
  {t:7,d:1.5,p:'outils',n:'CLING CLING CLING',a:'Trois coups de clé : tape sur un verre ou une bouteille'},
  {t:11.2,d:1.4,p:'gaz',n:'PSCHHHH, ça fuit',a:'« Pschhhhhhh », longtemps'},
  {t:14.8,d:1.6,p:'radio',n:'ALARME',a:'« Bip ! Bip ! Bip ! », vite et fort'},
  {t:19,d:1.4,p:'gaz',n:'ZIOUUUM, une soucoupe',a:'« Ziiiouuuuum », de l’aigu au grave'},
  {t:22.8,d:1.2,p:'outils',n:'Toc toc toc au hublot',a:'Trois petits coups sur la table'},
  {t:24.2,d:1.2,p:'outils',n:'CLONK, la porte s’ouvre',a:'« Clonk… pchhh »'}],
 repliques:[{t:1.6,d:2.6,q:'C'},{t:4.5,d:2.2,q:'M'},{t:8.8,d:2.2,q:'C'},{t:12.6,d:2,q:'M'},{t:16.6,d:2.2,q:'C'},{t:20.6,d:2,q:'M'},{t:25.6,d:2.2,q:'C'}],
 textes:[
  {n:'Les clés',l:['Houston, petit souci. La porte est fermée.','C’est toi qui as les clés ?','Je croyais que c’était toi.','Ouh là… ça tourne… ça tourne !','Pas de panique. Je gère.','Vite ! Demande-leur un double !','Ah. C’était ouvert.']},
  {n:'Les vacances',l:['Chéri, tu es sûr qu’on est bien garés ?','Parfaitement. Juste à côté de la Lune.','Et tu as pensé à fermer le gaz ?','Oups… je crois que ça fuit !','Respire. Enfin… pas trop.','Un chauffard ! Il nous a frôlés !','L’an prochain, c’est camping.']},
  {n:'La pizza',l:['Allô ? Ma pizza, elle arrive quand ?','Le livreur ne trouve pas l’adresse.','Troisième planète à gauche !','Aaah, je décolle ! Rattrape-moi !','Du calme. C’est sûrement le four.','Le voilà ! Hé ! La pizza, c’est ici !','Trop tard. Elle sera froide.']},
  {n:'Le plombier',l:['Alors, monsieur le plombier ? C’est grave ?','Ça dépend. Vous avez un gros budget ?','Doucement ! C’est une location !','Oh oh… petite fuite… toute petite !','Et ça, c’est compris dans le devis ?','Ah ! Voilà mon collègue !','Bon. Je vais demander à l’autre.']},
  {n:'La photo',l:['Souris ! On fait la photo pour mamie.','Attends, je prends la pose du héros.','Arrête de taper, ça fait flou !','Aaah ! Prends-moi de profil !','Ne bouge plus. Voilà. Parfait.','Hé ! Il a gâché la photo, celui-là !','Ah. Lui aussi veut être sur la photo.']},
  {n:'L’auto-école',l:['Leçon de conduite. Où est le volant ?','Y en a pas. On tape, et ça démarre.','Et le frein ? Il est où, le frein ?','Ah ! J’ai trouvé l’accélérateur !','Les mains à dix heures dix, j’ai dit !','Priorité à droite ! À DROITE !','Monsieur l’agent, c’est lui !']},
  {n:'Le ménage',l:['Tu as pensé à sortir les poubelles ?','On est déjà dehors, chérie.','Et le bricolage, c’est pour quand ?','Voilà, voilà… oups. J’ai percé !','Bravo. Mamie arrive dans une heure.','La voilà ! Elle a changé de voiture !','Bonsoir mamie. Tu as rétréci, non ?']}]}
];

/* Le rythme : toutes les durées d'un film (répliques, bruits, image) sont multipliées par k. 1 = le rythme d'origine, serré ;
   1,3 = tranquille, le réglage de départ. L'écran choisit (réglage « Rythme des films »), les téléphones suivent. */
const FILMS=[];let RYTHME=0;
function rythme(k){k=Math.min(2,Math.max(.8,+k||1.3));if(k===RYTHME)return;RYTHME=k;FILMS.length=0;
  for(const F of FILMS_BASE)FILMS.push({...F,k,duree:+(F.duree*k).toFixed(3),bruits:F.bruits.map(b=>({...b,t:b.t*k,d:b.d*k})),repliques:F.repliques.map(r=>({...r,t:r.t*k,d:r.d*k}))})}
rythme(1.3);

/* Les tons imposés : chaque doubleur en reçoit un, différent de celui du voisin. Courts, pour tenir sous le prénom à la projection. */
const TONS=['en chuchotant','comme un commentateur de foot','en chantant de l’opéra','avec une voix de robot','comme un méchant de film','en bébé qui apprend à parler','le nez bouché','comme au journal télévisé','en amoureux transi','en vieux pirate','comme un prof très sévère','en pleurant à chaudes larmes','en riant sans pouvoir s’arrêter','à toute vitesse','au ralenti','comme une sorcière','en ado blasé','en très vieille grand-mère','comme dans un documentaire animalier','en rappeur','comme un GPS','en sergent qui hurle ses ordres','comme un vendeur sur le marché','en personne très snob','en zozotant','la bouche pleine','comme un cow-boy','en ayant très, très sommeil','comme une princesse de conte','en chevrotant de peur'];

/* Les extraits : fenêtre d'écoute autour de chaque réplique et de chaque bruit (secondes avant, secondes après) */
const MARGE={voix:[.35,.55],bruit:[.35,.5]};

/* espaces fines avant la ponctuation haute, pour que « ! » ne passe jamais seul à la ligne */
const typo=t=>String(t).replace(/ ([?!:;»])/g,'\u202f$1').replace(/« /g,'«\u202f');
/* Ce que fait un joueur dans un film : ses répliques et ses bruitages, dans l'ordre, et les fenêtres où son micro enregistre.
   role = {v:[personnages], p:[pistes]}, texte = numéro du dialogue (-1 : version libre). */
function partition(film,role,texte){const C=[];if(!role)return{C,F:[]};
  film.repliques.forEach((r,i)=>{if(role.v.includes(r.q))C.push({t:r.t,d:r.d,type:'voix',q:r.q,n:texte>=0?film.textes[texte].l[i]:'',i})});
  for(const b of film.bruits)if(role.p.includes(b.p))C.push({t:b.t,d:b.d,type:'bruit',p:b.p,n:b.n,a:b.a});
  C.sort((a,b)=>a.t-b.t);const F=[];
  for(const c of C){const m=MARGE[c.type],a=Math.max(-.3,c.t-m[0]),b=Math.min(film.duree+.4,c.t+c.d+m[1]),d=F[F.length-1];if(d&&a<=d[1]+.25)d[1]=Math.max(d[1],b);else F.push([a,b])}
  return{C,F}}
