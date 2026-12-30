/* Le journal télévisé fou : les grandes rubriques, jouées par les invités. À retoucher librement.
   Mêmes règles d'écriture que depeches.js pour les mots à changer {mot d'origine|famille}.
   {A} et {B} sont des prénoms : le jeu écrit tout seul « d'Inès » ou « qu'Inès ». Rien ne doit s'accorder avec eux (« notre athlète », jamais « notre champion »). */
Object.assign(window.JOURNAL.RUBRIQUES,{micro:['MICRO-TROTTOIR','#f08a24'],match:['LE GRAND MATCH','#2fb457'],debat:['LE GRAND DÉBAT','#e5484d'],expert:['L\'INVITÉ DU JOUR','#a45cf0'],carte:['LA MÉTÉO','#35a8ff']});
window.JOURNAL.RUB={

/* ---------- le micro-trottoir : une question, puis des passants. Chaque invité découvre qui il est et ce qu'il pense. ---------- */
micro:{
s:['un micro-trottoir sans filtre','l\'avis des passants','la parole aux gens de la rue'],
/* la question du jour, lue par le présentateur */
Q:[
  'La question du jour : faut-il autoriser {les trottinettes|chose} {à l\'école|lieu} ? Nous avons tendu notre micro aux passants.',
  'La question du jour : peut-on encore {siffler|verbe} en public, en toute liberté ? Réponse des passants.',
  'La question du jour : que feriez-vous avec {un million|nombre} euros et {une valise|chose} ? Nous sommes descendus dans la rue.',
  'La question du jour : faut-il offrir {un vélo|chose} à chaque habitant ? Notre micro est allé se promener.',
  'La question du jour : avez-vous déjà vu {un renard|animal} {en ville|lieu} ? Les passants témoignent.',
  'La question du jour : la vie était-elle plus belle avant l\'invention de la brosse à dents ? On écoute les passants.',
  'La question du jour : faut-il apprendre à {nager|verbe} dès la maternelle ? Le débat est vif sur le trottoir.',
  'La question du jour : accepteriez-vous d\'échanger votre voiture contre {un cheval|animal} ? Les passants n\'ont pas hésité.',
  'La question du jour : pourquoi le lundi existe-t-il encore ? Nous avons posé la question {place du Marché|lieu}.',
  'La question du jour : mange-t-on trop souvent {des pâtes|aliment} ? Notre micro a recueilli des avis tranchés.',
  'La question du jour : à qui faut-il confier les clés du pays ? Beaucoup de passants proposent {le maire|qui}.',
  'La question du jour : faut-il remettre {le chapeau|chose} à la mode ? Le trottoir a parlé.',
  'La question du jour : combien de temps peut-on tenir sans {regarder son téléphone|verbe} ? Les passants avouent tout.',
  'La question du jour : et vous, qu\'avez-vous fait de votre dimanche ? Notre micro a osé la poser {dans la rue|lieu}.'],
/* les passants : n = le personnage, v = la voix à prendre, e = un dessin, t = ce qu'il dit */
P:[
  {n:'Une mamie très pressée',v:'comme une mamie très pressée',e:'👵',t:'Vite, vite, j\'ai {un gâteau|chose} sur le feu ! De mon temps, on savait {tricoter|verbe}, et personne ne se plaignait.'},
  {n:'Un cow-boy perdu',v:'comme un cow-boy fatigué',e:'🤠',t:'Écoute, étranger. J\'ai traversé tout le pays avec {mon cheval|animal}, et je peux te dire une chose : « {Le soleil tape|phrase} ».'},
  {n:'Quelqu\'un de très amoureux',v:'en étant fou amoureux, les yeux dans le vide',e:'😍',t:'Pardon, je n\'ai pas entendu la question. Je pense à {ma fiancée|qui}, à ses yeux, et à son parfum {fleuri|adjectif}.'},
  {n:'Un espion très discret',v:'en chuchotant, en regardant partout',e:'🕵️',t:'Chut. On nous écoute. Rendez-vous à minuit {sur le pont|lieu}, et surtout, venez avec {un journal|chose}.'},
  {n:'Un bébé de deux ans',v:'comme un bébé de deux ans',e:'👶',t:'Veux pas ! Veux {mon biberon|chose} ! Et veux aussi {de la compote|aliment}, tout de suite, sinon je pleure !'},
  {n:'Un aristocrate vexé',v:'avec un accent très snob, le menton en l\'air',e:'🧐',t:'Quelle question vulgaire. Chez nous, on ne parle pas de cela. On préfère {jouer au bridge|verbe} {dans le petit salon|lieu}.'},
  {n:'Un supporter en feu',v:'en hurlant comme dans un stade',e:'📣',t:'Allez, allez, allez ! Moi, je donnerais tout pour voir {le gardien|qui} {soulever la coupe|verbe} ! Allez !'},
  {n:'Quelqu\'un qui a froid',v:'en grelottant de froid',e:'🥶',t:'Je suis sorti deux minutes pour acheter {du pain|aliment}, et me voilà coincé dehors avec {une écharpe|chose}. Aidez-moi.'},
  {n:'Un vieux pirate',v:'comme un vieux pirate',e:'☠️',t:'Mille sabords ! Sur mon bateau, celui qui pose cette question, on l\'oblige à {nettoyer le pont|verbe} avec {un perroquet|animal} !'},
  {n:'Quelqu\'un qui a tout vu',v:'comme le témoin d\'un film policier',e:'👀',t:'J\'ai tout vu. Il était {vingt|nombre} heures. {Un inconnu|qui} est passé en courant, avec {un sac|chose}. Je n\'en dirai pas plus.'},
  {n:'Une diva d\'opéra',v:'en chantant, façon opéra',e:'🎭',t:'Ah ! Vous m\'avez reconnue ! Oui, c\'est bien moi, le talent le plus {pur|adjectif} jamais entendu {à l\'opéra|lieu} !'},
  {n:'Un robot en panne',v:'comme un robot en panne',e:'🤖',t:'Bip. Question enregistrée. Réponse : « {Tout va bien|phrase} ». Erreur. Erreur. Veuillez insérer {une pile|chose}.'},
  {n:'Quelqu\'un au bord des larmes',v:'au bord des larmes',e:'😭',t:'Vous ne pouvez pas comprendre. Tout ça me rappelle {un ami|qui}. Il aimait tellement {marcher sous la pluie|verbe}.'},
  {n:'Un commerçant du marché',v:'en criant comme au marché',e:'🥕',t:'Approchez, approchez ! Elle est belle, elle est fraîche ! {Trois|nombre} euros {du poisson|aliment}, et je vous offre {un panier|chose} !'},
  {n:'Un ado qui s\'ennuie',v:'comme un ado qui s\'ennuie très fort',e:'🙄',t:'Franchement, je sais pas. Moi, ma vie, c\'est {dormir|verbe}. Et après, quand j\'ai le temps, « {Laissez-moi tranquille|phrase} ».'},
  {n:'Un sorcier du dimanche',v:'comme une sorcière',e:'🧙',t:'Je l\'ai vu dans ma boule de cristal : demain, vous croiserez {un inconnu|qui}, et vous finirez {riche|adjectif}.'},
  {n:'Quelqu\'un de très poli',v:'avec un immense sourire (mais sans rire !)',e:'😁',t:'Bonjour, merci, je vous en prie. Puis-je vous offrir {une fleur|chose} ? Non ? Alors {un chaton|animal} ? Merci. Au revoir. Merci.'},
  {n:'Un scientifique survolté',v:'comme un savant fou',e:'🧪',t:'J\'ai étudié la question pendant {dix|nombre} ans ! La réponse est simple : il suffit de {réfléchir|verbe} avec {un entonnoir|chose} sur la tête !'},
  {n:'Quelqu\'un qui a sommeil',v:'en bâillant',e:'😴',t:'Hein ? Quoi ? Je dormais debout. J\'ai rêvé que j\'étais marié avec {une actrice|qui}, {sur une plage|lieu}. C\'était bien.'},
  {n:'Un général à la retraite',v:'comme un général qui donne des ordres',e:'🎖️',t:'Garde à vous ! Je veux {cent|nombre} volontaires, ici, avec {un casque|chose}, prêts à {ramper|verbe} ! Rompez !'},
  {n:'Quelqu\'un de très jaloux',v:'très en colère',e:'😡',t:'Ah oui ? Et pourquoi c\'est toujours {le voisin|qui} qui a droit à {une piscine|chose}, hein ? Et moi, alors ?'},
  {n:'Un poète des rues',v:'comme un poète très inspiré',e:'✍️',t:'Ô temps {cruel|adjectif}, toi qui passes comme {un oiseau|animal}, laisse-moi encore {rêver|verbe}, jusqu\'à demain matin.'}],
F:['Merci aux passants pour leur franchise. On retiendra surtout cette phrase : « {Il fait beau|phrase} ».','Voilà pour l\'avis de la rue. Notre micro, lui, est rentré se coucher {au bureau|lieu}.','Fin de ce micro-trottoir. Si vous vous êtes reconnu, passez à la rédaction récupérer {votre parapluie|chose}.']},

/* ---------- le grand match : le présentateur commente au ralenti, deux invités miment. t = le commentaire, a et b = ce que chacun mime. ---------- */
match:{
L:[
 {t:'Le cent mètres en pantoufles',s:'la finale du cent mètres en pantoufles',i:'Place au sport : c\'est la finale du cent mètres en pantoufles. Couloir un, {A}. Couloir deux, {B}. On revoit la course au ralenti.',p:[
   ['Les deux athlètes sont au départ. Regardez cette concentration. {A} pense très fort à {la victoire|chose}.','Position de départ : tu trembles de concentration','Position de départ : tu regardes ton voisin de travers'],
   ['C\'est parti ! {B} prend la tête, mais que se passe-t-il ? {Un spectateur|qui} traverse la piste !','Tu cours au ralenti, les joues qui ballottent','Tu cours en tête, tu freines, tu évites quelqu\'un de justesse'],
   ['Oh ! {A} perd une pantoufle et continue avec {une basket|chose} au pied. Quel courage !','Tu perds une pantoufle et tu cours à cloche-pied','Tu te retournes en courant et tu te moques'],
   ['Et c\'est {A} qui l\'emporte, d\'un orteil, en {douze|nombre} minutes ! Le public se met à {applaudir|verbe}.','Tu passes la ligne d\'arrivée, tu pleures de joie','Tu tombes à genoux, tu pleures de rage']]},
 {t:'Le tennis sans balle',s:'un match de tennis sans balle',i:'Direction le court central : {A} affronte {B} en finale du tournoi de tennis sans balle. Voici le dernier point, au ralenti.',p:[
   ['{A} s\'apprête à servir. Un service {puissant|adjectif}, travaillé tout l\'hiver {au club|lieu}.','Tu fais rebondir une balle invisible, tu lances, tu sers','Tu attends le service en te dandinant'],
   ['Quel retour de {B} ! La balle passe au-dessus du filet, et frôle {l\'arbitre|qui} !','Tu regardes la balle passer au-dessus de ta tête','Tu renvoies la balle avec un cri muet terrible'],
   ['Oh, la glissade ! {A} se rattrape avec {une serviette|chose} et réussit à {rester debout|verbe} !','Tu glisses en grand écart et tu renvoies quand même','Tu montes au filet comme un tigre'],
   ['Balle de match ! C\'est {B} qui gagne, et qui repart avec {un trophée|chose} et {un chèque|chose}.','Tu casses ta raquette sur ton genou','Tu t\'écroules de bonheur et tu envoies des baisers']]},
 {t:'Le lever de petit-beurre',s:'les championnats de lever de petit-beurre',i:'Championnats du monde de lever de petit-beurre : deux colosses, {A} et {B}, un seul biscuit. On revoit tout, au ralenti.',p:[
   ['Les deux athlètes se mettent du talc sur les mains. {A} a mangé {du riz|aliment} toute la semaine pour ce moment.','Tu te mets du talc et tu souffles comme un bœuf','Tu te mets du talc et tu gonfles les biceps'],
   ['{A} soulève ! Le biscuit pèse {huit|nombre} grammes ! Ses jambes tremblent, son visage devient {rouge|adjectif} !','Tu soulèves un biscuit de deux tonnes, tu trembles','Tu fais semblant de bâiller pour le vexer'],
   ['Au tour de {B}, qui appelle {son entraîneur|qui} à l\'aide. Le stade retient son souffle.','Tu croises les doigts pour qu\'il rate','Tu soulèves, tu montes, tu montes, tu vacilles'],
   ['Et c\'est la victoire de {B} ! Le biscuit, lui, sera exposé {au musée|lieu}.','Tu manges le biscuit pour te venger','Tu tiens le biscuit au-dessus de ta tête et tu salues la foule']]},
 {t:'La natation sur moquette',s:'la finale de natation sur moquette',i:'Il n\'y avait plus d\'eau dans la piscine : la finale de natation aura donc lieu sur moquette. {A} contre {B}, au ralenti.',p:[
   ['Les deux finalistes entrent en scène. {A} porte {un bonnet|chose}, c\'est autorisé par le règlement.','Tu mets ton bonnet et tes lunettes, tu fais claquer l\'élastique','Tu t\'étires les bras comme une star'],
   ['Plongeon ! {B} nage déjà comme {un dauphin|animal}, dans un style {impeccable|adjectif}.','Tu plonges et tu nages le crawl debout','Tu nages le papillon debout, avec élégance'],
   ['Incroyable : {A} s\'arrête en plein milieu pour {respirer|verbe}, et perd {deux|nombre} secondes précieuses.','Tu avales la tasse, tu tousses, tu cherches ton bonnet','Tu passes sur le dos et tu fais coucou à ta famille'],
   ['{B} touche le mur ! C\'est l\'or ! Au micro, une seule réaction : « {C\'est magique|phrase} ».','Tu flottes sur le dos, tu boudes','Tu sors de l\'eau, tu te secoues comme un chien mouillé']]},
 {t:'Le curling de pantoufle',s:'une rencontre de curling historique',i:'Rencontre historique de curling : {A} lance, {B} balaie, et tout le pays s\'arrête de respirer. Voici le ralenti.',p:[
   ['{A} prépare son lancer. La pierre a disparu ce matin, elle est remplacée par {un pot de fleurs|chose}.','Tu fais glisser une pierre très lourde, un genou à terre','Tu tiens ton balai, tu vas bondir'],
   ['{B} balaie ! Quelle énergie ! On dirait {un ménage de printemps|chose} {dans un aéroport|lieu} !','Tu hurles des ordres sans aucun son','Tu balaies comme un possédé, dans tous les sens'],
   ['Attention, {un écureuil|animal} est sur la glace ! {A} tente de {le contourner|verbe} !','Tu glisses en agitant les bras','Tu chasses la bête avec ton balai'],
   ['La pierre s\'arrête à {trois|nombre} centimètres de la cible ! C\'est gagné pour tous les deux !','Tu sautes dans les bras de ton partenaire','Tu sautes dans les bras de ton partenaire']]},
 {t:'L\'escrime à la baguette',s:'un duel d\'escrime à la baguette',i:'Escrime à la baguette, bien cuite de préférence : {A} défie {B} pour le titre mondial. En garde, et au ralenti.',p:[
   ['Les deux adversaires se saluent. Le silence est {total|adjectif}. Dans les tribunes, {le boulanger|qui} pleure déjà.','Tu salues avec ta baguette et tu te mets en garde','Tu salues avec ta baguette et tu te mets en garde'],
   ['Attaque de {A} ! Parade de {B}, avec {un croûton|chose} ! C\'est du très haut niveau !','Tu attaques, une main dans le dos','Tu pares en arrière, les yeux ronds'],
   ['Oh ! {B} croque dans l\'arme de son adversaire ! C\'est interdit, sauf avec {du beurre|aliment} !','Tu regardes ta baguette rétrécir avec horreur','Tu croques la baguette adverse et tu mâches'],
   ['Touché ! {A} gagne par {quinze|nombre} miettes à deux et pourra enfin {se reposer|verbe}.','Tu fais ta révérence, la main sur le cœur','Tu meurs. Très, très lentement.']]},
 {t:'Le patinage en chaussettes',s:'le grand gala de patinage en chaussettes',i:'Place à la grâce : {A} et {B} présentent leur programme de patinage artistique en chaussettes. Au ralenti, c\'est encore plus beau.',p:[
   ['Le couple s\'élance sur le parquet. Leur chorégraphie s\'intitule « {Mon cœur glisse|phrase} ».','Tu patines avec grâce en regardant ton partenaire','Tu patines avec grâce en regardant ton partenaire'],
   ['{A} tente une triple boucle piquée, avec l\'élégance d\'un cygne {royal|adjectif}. Le jury note déjà {neuf|nombre}.','Tu tournes sur toi-même, les bras en l\'air','Tu montres ton partenaire au public, avec fierté'],
   ['Et maintenant, le porté ! {B} soulève {A} comme on soulève {une plume|chose} !','Tu fais semblant de t\'envoler, le bras tendu','Tu fais semblant de porter quelqu\'un, tu souffres en souriant'],
   ['Final sublime ! Le public lance {des fleurs|chose} sur la piste, et {la présidente du jury|qui} s\'évanouit.','Tu tiens la pose finale, une jambe en l\'air','Tu tiens la pose finale à genoux, les bras ouverts']]},
 {t:'La boxe des timides',s:'le combat de boxe de l\'année',i:'Dans le coin gauche, {A}. Dans le coin droit, {B}. Voici le combat des deux boxeurs les plus timides du monde, au ralenti.',p:[
   ['Premier round. Les deux athlètes se tournent autour et s\'offrent {un bonbon|chose}.','Tu tournes en garde, tu fais un petit coucou gêné','Tu tournes en garde, tu regardes tes pieds'],
   ['{A} envoie un crochet du gauche ! Et s\'excuse aussitôt en offrant {un mouchoir|chose} !','Tu donnes un coup au ralenti, puis tu demandes pardon','Tu reçois le coup, les joues qui vibrent'],
   ['Réplique de {B} ! Un direct {foudroyant|adjectif}, appris {dans un livre|lieu} !','Tu recules, tu recules, tu vas tomber','Tu donnes un direct en fermant les yeux'],
   ['Tout le monde est par terre ! L\'arbitre compte jusqu\'à {dix|nombre} et propose d\'aller plutôt {boire un thé|verbe}.','Tu tombes très lentement, en vrille','Tu tombes très lentement, comme un arbre']]},
 {t:'Le rodéo d\'aspirateur',s:'le grand rodéo d\'aspirateur',i:'En direct de l\'arène, le grand rodéo d\'aspirateur. {A} et {B} vont tenter de tenir huit secondes. On regarde le ralenti.',p:[
   ['{A} et {B} grimpent sur leur aspirateur. Le mien, dit {un cousin|qui}, s\'appelle Tornade.','Tu montes sur ton aspirateur comme sur un cheval','Tu montes sur ton aspirateur, il gigote déjà'],
   ['On ouvre les portes ! Quelle puissance ! {A} s\'accroche avec {une corde|chose} !','Ça te secoue dans tous les sens, une main en l\'air','Ça te secoue dans tous les sens, tu appelles à l\'aide'],
   ['L\'aspirateur de {B} vient d\'avaler {un rideau|chose} et {un caniche|animal} ! Du jamais vu !','Tu montres du doigt, la bouche grande ouverte','Tu essaies de récupérer quelque chose dans le tuyau'],
   ['{B} tient toujours ! {Huit|nombre} secondes ! La foule se lève pour {chanter l\'hymne|verbe} !','Tu décolles, tu planes, tu atterris','Tu lances ton chapeau en l\'air, comme au cinéma']]}],
A:['d\'une voix très grave et très lente, au ralenti'],
F:['Merci à nos deux athlètes. Résultat des contrôles : ils avaient pris {des vitamines|aliment}.','Bravo à {A} et à {B}. On leur apporte tout de suite {une médaille|chose}.','Quel match ! Rendez-vous l\'an prochain, {au stade|lieu}, pour la revanche.']},

/* ---------- le débat indéfendable : deux invités, deux idées absurdes. t = le titre, s = la mention au sommaire, a et b = les deux thèses. ---------- */
debat:{
L:[
 {t:'Faut-il supprimer le lundi ?',a:'Il faut supprimer le lundi, par la loi.',b:'Il faut trois lundis par semaine.'},
 {t:'Les chaussettes avec les sandales',a:'Chaussettes et sandales : c\'est la classe absolue.',b:'Les sandales devraient être interdites, même à la plage.'},
 {t:'La raclette aux Jeux olympiques',a:'La raclette est un sport olympique.',b:'Il faut manger la raclette froide, et sans fromage.'},
 {t:'Les poneys en ville',a:'Il faut remplacer toutes les voitures par des poneys.',b:'Les poneys sont des espions, il faut s\'en méfier.'},
 {t:'La sieste au travail',a:'La sieste doit être obligatoire, quatre heures par jour.',b:'Dormir, c\'est démodé : plus personne ne doit dormir.'},
 {t:'Le pyjama partout',a:'On doit pouvoir se marier en pyjama.',b:'On doit dormir en costume et cravate.'},
 {t:'Les escargots et la vitesse',a:'Les escargots vont trop vite, il faut des radars.',b:'L\'escargot est l\'avenir du transport scolaire.'},
 {t:'Les gros mots',a:'Il faut remplacer tous les gros mots par des légumes.',b:'Il faut parler uniquement en chantant.'},
 {t:'La pizza du matin',a:'La pizza froide est le meilleur petit déjeuner du monde.',b:'La pizza doit être mangée avec une paille.'},
 {t:'La vaisselle',a:'Faire la vaisselle devrait rapporter une médaille.',b:'Il faut jeter les assiettes et manger dans ses mains.'},
 {t:'Les beaux-parents',a:'Les beaux-parents devraient vivre dans votre salon.',b:'Les beaux-parents devraient vivre sur la Lune.'},
 {t:'Les nains de jardin',a:'Les nains de jardin doivent avoir le droit de vote.',b:'Les nains de jardin nous surveillent, il faut les juger.'},
 {t:'La douche',a:'Une douche par an suffit largement.',b:'Il faut prendre douze douches par jour, tout habillé.'},
 {t:'Noël toute l\'année',a:'Il faut fêter Noël tous les jours.',b:'Le Père Noël doit prendre sa retraite tout de suite.'},
 {t:'Les moustiques',a:'Le moustique est le meilleur ami de l\'homme.',b:'Les moustiques doivent payer des impôts.'},
 {t:'Marcher à reculons',a:'Il faut marcher à reculons, c\'est bien plus prudent.',b:'Il faut interdire la marche et tout faire à cloche-pied.'},
 {t:'Les moufles en été',a:'On doit porter des moufles toute l\'année.',b:'Les mains ne servent à rien, il faut utiliser ses pieds.'},
 {t:'Le chat au bureau',a:'Le chat doit être nommé chef de la famille.',b:'C\'est aux humains de miauler, pas aux chats.'},
 {t:'La retraite à trois ans',a:'On devrait partir à la retraite à trois ans.',b:'Les bébés devraient travailler, ils ont trop de temps libre.'},
 {t:'Le karaoké obligatoire',a:'Il faut chanter pour payer à la caisse.',b:'Seuls les gens qui chantent faux devraient avoir le droit de chanter.'},
 {t:'Les escaliers',a:'Les escaliers sont une arnaque, il faut des toboggans.',b:'Il faut ajouter des escaliers partout, même dans les lits.'},
 {t:'La coriandre et le chocolat',a:'Il faut mettre des cornichons dans le gâteau au chocolat.',b:'Le chocolat est un légume, il faut en manger cinq par jour.'}],
S:['un grand débat, sans aucun argument','un débat qui divise le pays','un débat brûlant'],
/* le présentateur lance le débat */
I:['Place au grand débat : « {T} ». Pour en parler, deux personnes qui n\'y connaissent rien : {A} et {B}. {A}, on vous écoute.','C\'est la question qui déchire les familles : « {T} ». {A} et {B} sont sur ce plateau et se détestent déjà. {A}, à vous.'],
/* ce que la régie leur impose de placer */
W:['À placer dans la plaidoirie : « {C\'est bon pour la santé|phrase} », et {un parapluie|chose}.','À placer dans la plaidoirie : l\'exemple de {Napoléon|qui}, et {une étude sérieuse|chose}.','À placer dans la plaidoirie : l\'envie de {vivre mieux|verbe}, et {du bon pain|aliment}.','À placer dans la plaidoirie : {un renard|animal} qui vit {en forêt|lieu}.'],
/* le face-à-face final : tous les deux en même temps, avec une contrainte */
X:['Face-à-face : répondez-vous en chuchotant.','Face-à-face : répondez-vous en chantant.','Face-à-face : répondez-vous sans jamais desserrer les dents.','Face-à-face : répondez-vous en vous faisant des compliments.','Face-à-face : répondez-vous comme deux bébés.','Face-à-face : répondez-vous au ralenti.','Face-à-face : répondez-vous les yeux dans les yeux, à dix centimètres.','Face-à-face : répondez-vous en pleurant.','Face-à-face : répondez-vous comme deux amoureux.','Face-à-face : répondez-vous en parlant tous les deux en même temps.'],
F:['Merci à nos deux invités, qui repartiront dans le même taxi avec {une bouteille d\'eau|chose}.','Un débat {constructif|adjectif}. La rédaction rappelle que personne n\'a eu raison.','Merci pour ce débat. Le perdant devra {serrer la main du gagnant|verbe}.']},

/* ---------- l'interview de l'expert : un invité découvre à l'antenne de quoi il est spécialiste. n = « référence mondiale … ». ---------- */
expert:{
S:['un invité exceptionnel','une interview exclusive','un invité que le monde entier nous envie'],
I:['Nous avons la chance de recevoir ce soir {A}, référence mondiale {N}. {A}, merci d\'être là.','Notre invité du jour a consacré sa vie entière à un seul sujet. Voici {A}, référence mondiale {N}. Bonsoir, {A}.'],
L:[
 {n:'de la chaussette',e:'🧦',q:['Première question, que tout le monde se pose : où partent les chaussettes qui disparaissent {dans la machine|lieu} ?','Vous affirmez que l\'on peut remplacer une chaussette par {un gant|chose}. Est-ce bien raisonnable ?','On vous a vu {dormir|verbe} avec {douze|nombre} chaussettes. Pouvez-vous vous expliquer ?','Quel est votre secret pour garder un pied toujours {propre|adjectif} ?']},
 {n:'de la sieste',e:'😴',q:['Vous dormez {vingt|nombre} heures par jour. Comment trouvez-vous le temps de {travailler|verbe} ?','Est-il vrai que l\'on peut faire la sieste {debout|lieu} ? Montrez-nous.','Que répondez-vous à {votre patron|qui}, qui vous traite de paresseux ?','Faut-il dormir avec {un oreiller|chose}, ou est-ce dangereux ?']},
 {n:'du petit pois',e:'🟢',q:['Vous avez passé dix ans à compter les petits pois. Vous vous êtes arrêté à {mille|nombre}. Pourquoi ?','Le petit pois a-t-il des sentiments, comme {un chien|animal} ?','Peut-on, oui ou non, {jouer au tennis|verbe} avec un petit pois ?','Vos adversaires préfèrent {la carotte|chose}. Que leur dites-vous, là, en direct ?']},
 {n:'du mouton',e:'🐑',q:['Vous vivez avec {quarante|nombre} moutons {dans un appartement|lieu}. Que disent les voisins ?','Quand un mouton n\'arrive pas à dormir, que compte-t-il ?','Pouvez-vous nous traduire cette phrase en mouton : « {Bonjour, comment allez-vous|phrase} » ?','Que faire si un mouton rencontre {un loup|animal} en vacances ?']},
 {n:'du bouton de chemise',e:'👔',q:['Le bouton du haut : ouvert, fermé, ou remplacé par {une épingle|chose} ?','Racontez-nous cette nuit terrible où vous avez perdu {un bouton|chose} {dans le train|lieu}.','Vous avez appris à {un singe|animal} à {boutonner une veste|verbe}. Dans quel but ?','Que pensez-vous de la fermeture éclair ? Restez correct, des enfants nous regardent.']},
 {n:'de l\'éternuement',e:'🤧',q:['Quel est le plus bel éternuement de votre carrière ? Refaites-le pour nous.','On dit que vous avez éternué {sur un ministre|lieu}. Que s\'est-il vraiment passé ?','Faut-il dire « à tes souhaits », ou plutôt « {Bravo|phrase} » ?','Un éternuement peut-il déplacer {une armoire|chose} ?']},
 {n:'du poisson rouge',e:'🐠',q:['Votre poisson rouge s\'appelle comme {un ancien président|qui}. Pourquoi ce choix ?','Un poisson rouge peut-il {conduire|verbe} ? Répondez franchement.','De quoi parle-t-on avec un poisson rouge pendant {huit|nombre} heures ?','Vous l\'avez emmené {au restaurant|lieu}. Qu\'a-t-il commandé ?']},
 {n:'du papier bulle',e:'📦',q:['Combien de bulles éclatez-vous chaque matin avant de {vous lever|verbe} ?','Vous vous êtes marié en papier bulle. Qu\'a dit {votre belle-mère|qui} ?','Faut-il emballer les enfants dans du papier bulle pour aller {à l\'école|lieu} ?','Imitez pour nous le bruit d\'un éclatement {parfait|adjectif}.']},
 {n:'du parapluie',e:'☂️',q:['Pourquoi le parapluie se retourne-t-il toujours devant {des inconnus|qui} ?','Vous ouvrez votre parapluie {dans la maison|lieu}. Cherchez-vous les ennuis ?','Peut-on voler avec un parapluie, si l\'on a mangé {léger|aliment} ?','Décrivez-nous votre première rencontre avec {un parapluie|chose}.']},
 {n:'de la chatouille',e:'🤭',q:['Quel est l\'endroit le plus dangereux du corps humain ? Ne montrez pas, dites-le.','Vous avez chatouillé {un crocodile|animal}. Comment va votre bras ?','Peut-on se chatouiller tout seul avec {une plume|chose} ? Essayez.','Vous proposez {neuf|nombre} minutes de chatouilles par jour, remboursées. Qui va payer ?']},
 {n:'du camembert',e:'🧀',q:['Un bon camembert doit-il savoir {se tenir|verbe} à table ?','Vous parlez à vos fromages {à la cave|lieu}. Répondent-ils ?','Vous avez comparé {un ami|qui} à un camembert. L\'a-t-il bien pris ?','Quel vin servir avec un camembert de {trois|nombre} ans ?']},
 {n:'de la file d\'attente',e:'🚶',q:['Votre plus belle attente a duré {six|nombre} heures {à la poste|lieu}. Qu\'avez-vous ressenti ?','Que faire quand {quelqu\'un|qui} vous passe devant ?','Vous faites la queue même chez vous. Pour attendre quoi ?','Un exercice simple pour bien {patienter|verbe}, à faire en famille ?']},
 {n:'de la moustache',e:'👨',q:['Un visage à moustache est-il forcément {honnête|adjectif} ? Votre livre le laisse entendre.','Que cache-t-on dans une moustache ? On parle de {miettes|chose}.','Faut-il en mettre une à {son chat|animal} ?','Vous n\'en portez pas ce soir. Le pays s\'inquiète. Que s\'est-il passé {ce matin|lieu} ?']},
 {n:'du bonhomme de neige',e:'⛄',q:['Un bonhomme de neige est-il heureux {en été|lieu} ?','Carotte ou {branche|chose} : que choisir pour le nez ?','Vous avez vécu {trois|nombre} mois avec l\'un d\'eux. Pourquoi avoir rompu ?','Que murmure un bonhomme de neige à {un enfant|qui}, la nuit ?']},
 {n:'de la brouette',e:'🛒',q:['Vous êtes venu ce soir en brouette. Où l\'avez-vous garée ?','Peut-on {faire le tour du monde|verbe} en brouette ?','Que transportiez-vous le jour où l\'on vous a arrêté avec {du sable|aliment} ?','Une seule roue : est-ce un oubli, ou un choix {artistique|adjectif} ?']},
 {n:'du silence',e:'🤐',q:['Pouvez-vous nous faire écouter un très beau silence ?','Quel est le bruit que vous détestez le plus : {le marteau|chose}, ou {le coq|animal} ?','Vous n\'avez rien dit pendant {vingt|nombre} ans. Quel fut votre premier mot ?','Et là, maintenant, avez-vous envie de {crier|verbe} ?']}],
/* le début de la réponse, montré seulement à l'expert, pour ceux qui n'ont pas d'idée */
A:['Excellente question. Tout a commencé quand…','Les chiffres sont formels :','Je vais choquer beaucoup de monde, mais…','Ma grand-mère disait toujours…','C\'est un grand malentendu. En réalité…','Je l\'ai prouvé dans mon laboratoire :','Personne n\'ose le dire, alors je le dis :','Attendez, je vais vous faire une démonstration.','Je refuse de répondre. Enfin si :','C\'est très émouvant pour moi, parce que…','Mes confrères ont tort, et voici pourquoi :','Il y a trois raisons. La première…','C\'est exactement comme en amour :','Je l\'ai appris à mes dépens, un soir d\'orage…'],
/* le mot à placer dans la réponse, choisi par la régie */
W:['Mot à placer dans la réponse : {une fourchette|chose}.','Mot à placer dans la réponse : {un pigeon|animal}.','Phrase à placer dans la réponse : « {Je n\'ai rien à cacher|phrase} ».','À placer dans la réponse : {du beurre|aliment}.','À placer dans la réponse : {mon oncle|qui}.','À placer dans la réponse : l\'envie de {tout plaquer|verbe}.','À placer dans la réponse : {dans un placard|lieu}.'],
F:['Merci, {A}. Votre livre sort demain, avec {un marque-page|chose} offert.','Merci pour ces lumières. Nous en savons désormais encore moins qu\'avant.','Merci, {A}. On me dit que {le ministre|qui} vous attend dehors, et qu\'il n\'est pas content.']},

/* ---------- la météo à mimer, devant une carte absurde ---------- */
meteo:{
/* img = le numéro de la carte (img/carte0.webp…), z = [phrase de lieu, nom écrit, x, y] (x et y : place sur l'image, de 0 à 1) */
C:window.CARTES||[],
I:['Et maintenant, la météo, avec {A}, devant notre carte officielle du pays. {A}, à vous.','Tout de suite, le temps qu\'il fera demain. {A}, ne touchez pas la carte, la peinture est fraîche.'],
I0:['Et maintenant, la météo, devant notre carte officielle du pays.'],
/* t = le bulletin ({Z} = la région), m = ce qu'il faut mimer, e = ce qui tombe sur la carte, d = températures possibles, c = le mouvement (pluie, vent, monte, saute) */
P:[
 {t:'{Z}, alerte aux averses de fromage : prévoyez {un parapluie|chose} et beaucoup de pain.',m:'Tu reçois des morceaux de fromage sur la tête, tu en goûtes un',e:['🧀'],c:'pluie'},
 {t:'{Z}, le vent soufflera à {cent|nombre} kilomètres à l\'heure. Accrochez-vous à {un poteau|chose}.',m:'Tu avances contre un vent terrible, tu manques de t\'envoler',e:['🍃','🧢','🧻'],c:'vent'},
 {t:'{Z}, canicule. On pourra faire cuire {des œufs|aliment} sur le trottoir.',m:'Tu fonds comme une glace, jusqu\'au sol',e:['☀️','🔥'],c:'monte'},
 {t:'{Z}, chute brutale de chaussettes en fin de matinée, surtout {près de la rivière|lieu}.',m:'Tu essaies d\'attraper des chaussettes qui tombent du ciel',e:['🧦'],c:'pluie'},
 {t:'{Z}, un épais brouillard. Pour rentrer chez vous, suivez {un gendarme|qui}.',m:'Tu avances à tâtons, les bras tendus, tu te cognes',e:['🌫️','☁️'],c:'vent'},
 {t:'{Z}, orages violents. À chaque coup de tonnerre, il faudra {compter jusqu\'à dix|verbe}.',m:'Tu sursautes à chaque coup de tonnerre, tu te caches',e:['⚡','🌩️'],c:'pluie'},
 {t:'{Z}, sol très glissant dès l\'aube, à cause d\'un choc entre un camion de savon et {une moto|chose}.',m:'Tu glisses, tu te rattrapes, tu glisses encore',e:['🧼','💧'],c:'saute'},
 {t:'{Z}, invasion de moustiques gros comme {des poulets|animal}. Sortez couverts.',m:'Tu te bats contre un moustique géant',e:['🦟'],c:'saute'},
 {t:'{Z}, il neigera de la purée jusqu\'à {onze|nombre} heures.',m:'Tu marches avec de la purée jusqu\'aux genoux',e:['🥔','❄️'],c:'pluie'},
 {t:'{Z}, une vague de chatouilles remontera par le sud, avec un pic {dans les écoles|lieu}.',m:'Des chatouilles t\'attaquent de partout, et tu résistes',e:['😂'],c:'monte'},
 {t:'{Z}, grand soleil : un temps parfait pour {faire de la voile|verbe} en famille.',m:'Tu bronzes, tu te retournes comme une crêpe',e:['☀️','🌴'],c:'monte'},
 {t:'{Z}, la marée sera si forte que l\'on retrouvera {un coquillage|chose} dans les baignoires.',m:'Tu nages, tu bois la tasse, tu fais signe à un bateau',e:['🌊','🐟'],c:'vent'},
 {t:'{Z}, pluie de canards en plastique. Le trafic sera {perturbé|adjectif}.',m:'Tu esquives des canards qui tombent, tu en caresses un',e:['🦆'],c:'pluie'},
 {t:'{Z}, froid polaire. Même {le boulanger|qui} portera trois manteaux.',m:'Tu gèles, morceau par morceau, jusqu\'à devenir une statue',e:['❄️','🥶'],c:'pluie'},
 {t:'{Z}, tremblement de terre très léger, de {deux|nombre} heures à midi.',m:'Tout ton corps tremble, sauf ta tête',e:['⛰️','💥'],c:'saute'},
 {t:'{Z}, une forte odeur de chaussette arrivera avec {le facteur|qui}.',m:'Tu sens une odeur épouvantable, tu cherches d\'où elle vient',e:['🧦','💨'],c:'vent'},
 {t:'{Z}, tornade de confettis : ne sortez pas sans {un balai|chose}.',m:'Une tornade t\'emporte, tu tournes sur toi-même',e:['🎊','🎉'],c:'saute'},
 {t:'{Z}, éclipse totale : il fera nuit toute la journée, sauf {au bord de la mer|lieu}.',m:'Tu cherches l\'interrupteur dans le noir, tu marches sur un jouet',e:['🌑','⭐'],c:'monte'},
 {t:'{Z}, de la confiture par endroits. Vos chaussures risquent de coller {au sol|lieu}.',m:'Tes pieds collent au sol, tu tires de toutes tes forces',e:['🍓','🍯'],c:'pluie'},
 {t:'{Z}, un papillon {coloré|adjectif} vous suivra toute la journée.',m:'Un papillon se pose sur ton nez, tu n\'oses plus bouger',e:['🦋'],c:'saute'},
 {t:'{Z}, retour des dinosaures en début de soirée. Pensez à {fermer les volets|verbe}.',m:'Tu es un dinosaure qui découvre la ville',e:['🦖','🦕'],c:'saute'},
 {t:'{Z}, il n\'y aura pas de temps du tout. Pour en trouver, renseignez-vous {à la mairie|lieu}.',m:'Tu ne bouges plus du tout, comme une image en pause',e:['❓'],c:'monte'}]}
};
