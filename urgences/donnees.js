/* Les urgences : tout le contenu du jeu (les textes sont ici). Lu par l'écran et par les téléphones.
   INSTRUMENTS : nom (avec l'article, il sert dans les phrases), pictogramme, geste du chirurgien une fois l'instrument reçu
   (t = suivre les pointillés, v = toucher la cible qui bouge, f = frotter).
   MAUX : des expressions prises au pied de la lettre, que le scanner montre dans le corps du patient. Chacun se soigne en trois
   instruments, dans l'ordre. Un patient n'a jamais deux maux au même endroit (z).
   Pour ajouter un instrument ou un mal : une ligne ici, puis `node outils/icones.mjs` si le pictogramme est nouveau. */
const URG=(()=>{
const INSTRUMENTS={
  bistouri:['le bistouri','scalpel','t'],pince:['la pince','pincers','v'],ciseaux:['les ciseaux','scissors','t'],seringue:['la seringue','syringe','v'],
  stetho:['le stéthoscope','stethoscope','f'],pansement:['le pansement','sticking-plaster','f'],bande:['la bande','bandage-roll','t'],perfusion:['la perfusion','medical-drip','v'],
  thermo:['le thermomètre','medical-thermometer','v'],loupe:['la loupe','magnifying-glass','f'],aiguille:['l’aiguille','sewing-needle','t'],fil:['la bobine de fil','sewing-string','t'],
  scie:['la scie','hand-saw','t'],serrejoint:['le serre-joint','clamp','v'],gants:['les gants','gloves','f'],pipette:['la pipette','eyedropper','v'],
  gelule:['la gélule','pill','v'],spray:['le spray','spray','f'],agrafeuse:['l’agrafeuse','stapler','v'],ventouse:['la ventouse','plunger','v'],
  aimant:['l’aimant','magnet','v'],tournevis:['le tournevis','screwdriver','f'],cleplate:['la clé plate','wrench','f'],molette:['la clé à molette','monkey-wrench','f'],
  marteau:['le marteau','claw-hammer','v'],piedbiche:['le pied-de-biche','crowbar','t'],tirebouchon:['le tire-bouchon','corkscrew','f'],aspirateur:['l’aspirateur','vacuum-cleaner','f'],
  balai:['le balai','broom','f'],extincteur:['l’extincteur','fire-extinguisher','f'],seau:['le seau','empty-metal-bucket','v'],arrosoir:['l’arrosoir','watering-can','f'],
  savon:['le savon','soap','f'],peigne:['le peigne','comb','t'],brosse:['la brosse à dents','toothbrush','f'],entonnoir:['l’entonnoir','funnel','v'],
  louche:['la louche','ladle','v'],fouet:['le fouet','whisk','f'],cuillere:['la cuillère','spoon','v'],epuisette:['l’épuisette','fishing-net','v'],
  filet:['le filet à papillons','bug-net','v'],canne:['la canne à pêche','fishing-pole','v'],crochet:['le crochet','hook','v'],corde:['la corde','rope-coil','t'],
  ancre:['l’ancre','anchor','v'],torche:['la lampe torche','flashlight','f'],sifflet:['le sifflet','whistle','v'],cloche:['la cloche','ringing-bell','f'],
  miel:['le pot de miel','honeypot','f'],bocal:['le bocal','mason-jar','v'],cage:['la cage','bird-cage','v'],panier:['le panier','basket','v'],
  flute:['la flûte','flute','f'],tambour:['le tambour','drum','v'],carotte:['la carotte','carrot','f'],saucisse:['la saucisse','sausage','f'],
  fromage:['le fromage','cheese-wedge','f'],plume:['la plume','feather','f'],tong:['les tongs','flip-flops','v'],chaussettes:['les chaussettes','socks','f'],
  parapluie:['le parapluie','umbrella','v'],cle:['la clé','key','v'],fer:['le fer à souder','soldering-iron','t'],robinet:['le robinet','tap','f'],
  baguettes:['les baguettes','chopsticks','v'],glacon:['le glaçon','ice-cube','f'],metre:['le mètre ruban','measure-tape','t'],perceuse:['la perceuse','drill','v'],
  pelote:['la pelote de laine','yarn','f']};

/* [id, zone, le mal, pictogramme, combien on en voit, trois gestes : instrument + à quoi il sert, phrase de guérison] */
const MAUX=[
  ['araignee','tete','une araignée au plafond','hanging-spider',1,[['torche','pour trouver l’araignée'],['balai','pour la déloger'],['bocal','pour l’emporter']],'L’araignée a quitté le plafond.'],
  ['velo','tete','un petit vélo dans la tête','dutch-bike',1,[['cleplate','pour démonter les roues'],['tournevis','pour dévisser le guidon'],['aimant','pour sortir les pièces']],'Le petit vélo est rangé au garage.'],
  ['poisson','tete','une mémoire de poisson rouge','tropical-fish',1,[['epuisette','pour attraper le poisson'],['bocal','pour le reloger'],['arrosoir','pour lui remettre de l’eau']],'Le poisson rouge a retrouvé un bocal.'],
  ['bourdon','tete','le bourdon','bee',1,[['miel','pour attirer le bourdon'],['filet','pour l’attraper'],['glacon','pour calmer la piqûre']],'Le bourdon s’est envolé.'],
  ['vers','tete','des vers à lui tirer du nez','earth-worm',3,[['baguettes','pour attraper les vers'],['canne','pour pêcher le dernier'],['aspirateur','pour nettoyer le nez']],'Les vers sont tirés du nez.'],
  ['ballons','tete','la tête en l’air','balloons',1,[['corde','pour retenir la tête'],['ancre','pour la lester'],['aiguille','pour percer les ballons']],'La tête est redescendue sur terre.'],
  ['pois','tete','un pois chiche dans la tête','peas',1,[['loupe','pour trouver le pois chiche'],['baguettes','pour le saisir'],['entonnoir','pour remettre de la cervelle']],'Le pois chiche est sorti.'],
  ['chat','gorge','un chat dans la gorge','cat',1,[['pelote','pour attirer le chat'],['pince','pour l’attraper par la peau du cou'],['panier','pour le déposer']],'Le chat est sorti. Miaou !'],
  ['vipere','gorge','une langue de vipère','snake',1,[['flute','pour charmer la vipère'],['panier','pour la ranger'],['savon','pour laver la langue']],'La vipère a rendu la langue.'],
  ['boule','gorge','une boule dans la gorge','eight-ball',1,[['ventouse','pour décoincer la boule'],['louche','pour la sortir'],['seau','pour la ranger']],'La boule est sortie.'],
  ['dent','gorge','une dent contre le chirurgien','tooth',1,[['torche','pour repérer la dent'],['pince','pour l’arracher'],['brosse','pour finir en beauté']],'Plus de dent contre personne.'],
  ['artichaut','coeur','un cœur d’artichaut','artichoke',1,[['stetho','pour écouter l’artichaut'],['ciseaux','pour couper les feuilles'],['pansement','pour consoler le cœur']],'Le cœur n’est plus un artichaut.'],
  ['pierre','coeur','un cœur de pierre','rock',1,[['marteau','pour casser la pierre'],['perceuse','pour percer le reste'],['balai','pour balayer les gravats']],'Le cœur de pierre a fondu.'],
  ['foudre','coeur','un coup de foudre','power-lightning',1,[['gants','pour ne pas s’électrocuter'],['pince','pour retirer l’éclair'],['pansement','pour refermer le cœur']],'Le cœur s’est remis du coup de foudre.'],
  ['papillons','ventre','des papillons dans le ventre','butterfly',5,[['bistouri','pour ouvrir'],['filet','pour attraper les papillons'],['aiguille','pour recoudre']],'Les papillons sont libres.'],
  ['noeud','ventre','l’estomac noué','knot',1,[['bistouri','pour ouvrir'],['peigne','pour démêler le nœud'],['fil','pour recoudre']],'L’estomac est dénoué.'],
  ['cheval','ventre','une fièvre de cheval','horse-head',1,[['thermo','pour mesurer la fièvre'],['carotte','pour faire sortir le cheval'],['glacon','pour rafraîchir le patient']],'La fièvre de cheval est tombée.'],
  ['loup','ventre','une faim de loup','wolf-head',1,[['saucisse','pour attirer le loup'],['cloche','pour sonner le dîner'],['corde','pour le tenir en laisse']],'Le loup est rassasié.'],
  ['parapluie','ventre','un parapluie avalé','umbrella',1,[['bistouri','pour ouvrir'],['crochet','pour attraper le manche'],['bande','pour refermer']],'Le parapluie est au porte-parapluies.'],
  ['feu','bassin','le feu aux fesses','flame',1,[['extincteur','pour éteindre le feu'],['seau','pour arroser encore'],['glacon','pour refroidir']],'Le feu est éteint. Ouf !'],
  ['oursins','bassin','des oursins dans les poches','sea-urchin',3,[['gants','pour ne pas se piquer'],['pince','pour retirer les oursins'],['seau','pour les remettre à l’eau']],'Les poches sont vides.'],
  ['chaises','bassin','le derrière entre deux chaises','wooden-chair',2,[['piedbiche','pour écarter les chaises'],['scie','pour en raccourcir une'],['pansement','pour le derrière']],'Le derrière a retrouvé une seule chaise.'],
  ['poil','main','un poil dans la main','hair-strands',1,[['loupe','pour trouver le poil'],['pince','pour l’arracher'],['pansement','pour consoler la main']],'Plus un poil dans la main : au travail !'],
  ['plante','main','la main verte','flower-pot',1,[['ciseaux','pour tailler la plante'],['arrosoir','pour l’arroser'],['gants','pour protéger la main']],'La plante est rempotée.'],
  ['fourmis','jambes','des fourmis dans les jambes','ant',6,[['bistouri','pour ouvrir'],['miel','pour attirer les fourmis'],['aspirateur','pour les aspirer']],'Plus une fourmi dans les jambes.'],
  ['coton','jambes','les jambes en coton','cotton-flower',4,[['bistouri','pour ouvrir'],['pince','pour retirer le coton'],['bande','pour bander les jambes']],'Les jambes tiennent debout.'],
  ['poule','jambes','la chair de poule','chicken',2,[['sifflet','pour appeler la poule'],['panier','pour la ramasser'],['chaussettes','pour réchauffer le patient']],'La poule est rentrée au poulailler.'],
  ['estomac','pieds','l’estomac dans les talons','stomach',1,[['crochet','pour accrocher l’estomac'],['canne','pour le remonter'],['agrafeuse','pour le fixer à sa place']],'L’estomac est remonté à sa place.'],
  ['plat','pieds','les pieds dans le plat','hot-meal',1,[['louche','pour vider le plat'],['savon','pour laver les pieds'],['chaussettes','pour les rhabiller']],'Les pieds sont sortis du plat.']
].map(m=>({id:m[0],z:m[1],nom:m[2],ic:m[3],n:m[4],pas:m[5],fin:m[6]}));

const PATIENTS=['Monsieur Tartempion','Madame Pinson','Tonton Bernard','Mamie Ginette','Papy Marcel','Tata Josiane','le voisin du dessus','la maîtresse d’école','le facteur','Cousin Kévin','la boulangère','Monsieur le maire','le moniteur d’auto-école','la gardienne'];

/* les complications : une par patient à partir du deuxième, tirées au sort */
const COMPLICATIONS={
  eternue:['PATIENT ENRHUMÉ','À chaque éternuement, les instruments changent de plateau. Surveillez vos téléphones !'],
  buee:['LUNETTES EMBUÉES','Le chirurgien ne voit plus que le dessin de l’instrument. Les assistants, eux, n’ont plus que les noms.'],
  illisible:['ORDONNANCE ILLISIBLE','Le chirurgien doit déchiffrer une écriture de médecin avant de crier.'],
  muet:['EXTINCTION DE VOIX','Le chirurgien n’a plus le droit de parler : il mime l’instrument !']};

/* les gages quand le cœur a lâché : {n} = celui qui a tendu le plus de mauvais instruments (sinon toute l'équipe) */
const GAGES=[
  ['🩺','{n} ausculte chaque joueur avec un stéthoscope imaginaire et annonce à chacun un diagnostic farfelu.'],
  ['🚑','Toute l’équipe traverse la pièce en file indienne en faisant la sirène de l’ambulance, {n} en tête.'],
  ['💉','{n} mime une piqûre en jouant les deux rôles : l’infirmier très sûr de lui, puis le patient très douillet.'],
  ['🤧','{n} éternue de cinq façons différentes : la souris, le grand-père, l’éléphant, la diva, le ninja.'],
  ['🦴','Toute l’équipe marche comme des squelettes jusqu’à la prochaine partie. Ça grince !'],
  ['😷','{n} raconte sa journée, la bouche cachée derrière le coude, comme sous un masque. Les autres doivent comprendre.'],
  ['🛏️','{n} joue le malade imaginaire pendant trente secondes : il faut au moins trois maladies inventées.'],
  ['👨‍⚕️','{n} présente ses excuses au patient, à genoux, avec la voix d’un chirurgien de série télé.'],
  ['💓','Toute l’équipe fait le bruit du moniteur cardiaque, de plus en plus vite, jusqu’au long biiiiip final.'],
  ['🩹','{n} joue les grands blessés : il faut traverser la pièce en boitant et en réclamant un bisou magique.'],
  ['🧼','Lavage de mains chirurgical pour tout le monde : trente secondes de frottage en l’air, coudes compris, sans rire.'],
  ['🥼','{n} annonce le dîner comme on annonce un diagnostic grave : « Je suis navré… ce sera des pâtes. »'],
  ['🫀','{n} fait un massage cardiaque à un coussin en chantant un refrain connu, bien en rythme.'],
  ['🌡️','{n} prend la température de la pièce : il faut déclarer trois personnes « beaucoup trop chaudes » ou « beaucoup trop froides », avec les soins qui vont avec.'],
  ['🧑‍⚕️','Toute l’équipe salue le patient perdu : dix secondes de silence… puis une ola pour le suivant.'],
  ['📋','{n} lit une ordonnance imaginaire à voix haute : trois médicaments inventés, avec leur mode d’emploi.']];

const court=n=>{const s=n.replace(/^(le |la |les |l’)/,'');return s[0].toUpperCase()+s.slice(1)};
const I={};for(const k in INSTRUMENTS){const[nom,ic,g]=INSTRUMENTS[k];I[k]={id:k,nom,court:court(nom),ic,g}}
return{I,IDS:Object.keys(I),MAUX,PATIENTS,COMPLICATIONS,GAGES,ZONES:['tete','gorge','coeur','ventre','bassin','main','jambes','pieds']}})();
if(typeof module!=='undefined')module.exports=URG;
