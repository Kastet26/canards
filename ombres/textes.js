/* Ombres chinoises : tous les textes du jeu. C'est le fichier à retoucher pour changer une consigne ou un gage.
   Les textes s'affichent au sol : courts, lisibles de loin, une idée par phrase. */
'use strict';
const ACTES=[
  {nom:'Les ombres sages',texte:'Elles ne bougent pas. Tout le monde dedans avant le gong !'},
  {nom:'Les ombres vivantes',texte:'Elles remuent, tournent, se promènent. Restez dedans !'},
  {nom:'Les ombres farceuses',texte:'Elles fondent, sautent, s’envolent. Méfiance !'},
  {nom:'Le grand dragon',texte:'Formez son corps, à la queue leu leu, et suivez-le.'}];

/* nom : le titre ; consigne : la phrase du haut ; court : le rappel retourné du bas */
const TEXTES={
  lune:{nom:'La pleine lune',consigne:'Tout le monde dans la lune, et rien qui dépasse !',court:'tous dans la lune'},
  eventail:{nom:'L’éventail',consigne:'Déployez-vous d’un bout à l’autre de l’éventail.',court:'tous dans l’éventail'},
  theiere:{nom:'La théière',consigne:'Il faut quelqu’un dans le bec et quelqu’un dans l’anse.',court:'tous dans la théière'},
  pagode:{nom:'La pagode',consigne:'Rangez-vous par étages, du socle jusqu’au toit.',court:'tous dans la pagode'},
  lotus:{nom:'La fleur de lotus',consigne:'Un pétale par personne, et pas un pied dehors !',court:'un pétale chacun'},
  chat:{nom:'Le chat',consigne:'Il lui faut deux oreilles, un gros ventre et une queue.',court:'tous dans le chat'},
  carpes:{nom:'Les carpes',consigne:'Elles tournent dans le bassin : choisissez la vôtre et suivez-la.',court:'suivez votre carpe'},
  papillon:{nom:'Le papillon',consigne:'Ses ailes s’ouvrent et se referment : écartez-vous, serrez-vous !',court:'suivez les ailes'},
  crabe:{nom:'Le crabe',consigne:'Il marche de travers, sans prévenir. Vous aussi !',court:'restez sur le crabe'},
  tortue:{nom:'La tortue',consigne:'Elle avance sans se presser… puis rentre tout dans sa carapace.',court:'restez sur la tortue'},
  moulin:{nom:'Le moulin à vent',consigne:'Une aile chacun, et tournez avec lui. Attention, le vent change !',court:'restez sur votre aile'},
  yinyang:{nom:'Le yin et le yang',consigne:'Il tourne : restez dans le noir. Le point noir est pour une seule personne !',court:'restez dans le noir'},
  grenouille:{nom:'La grenouille',consigne:'Quand elle saute, tout le monde saute avec elle !',court:'suivez la grenouille'},
  croissant:{nom:'La lune qui maigrit',consigne:'Elle fond à vue d’œil : serrez-vous dans ce qu’il en reste !',court:'serrez-vous dans la lune'},
  globe:{nom:'Le poisson-globe',consigne:'Il gonfle, il se dégonfle. Ne vous laissez pas surprendre !',court:'restez dans le poisson'},
  tangram:{nom:'Le tangram',consigne:'Montez sur une pièce et suivez-la. Que vont-elles dessiner ?',court:'suivez votre pièce'},
  lanternes:{nom:'Les lanternes',consigne:'Chacun sa lanterne. Si la vôtre s’envole, filez chez un voisin !',court:'restez sur une lanterne'},
  sablier:{nom:'Le sablier',consigne:'Le sable coule : passez de l’autre côté avec lui, mais pas tous à la fois !',court:'restez dans le sable'},
  dragon:{nom:'Le grand dragon',consigne:'Chacun dans un anneau du dragon. Suivez-le : il court après sa perle !',court:'suivez le dragon'}};

const ACCUEIL={sous:'Le grand théâtre d’ombres',titre:'Ombres chinoises',texte:'Une ombre arrive sur l’écran : glissez-vous dedans, tous, avant le gong !'};
const GONG=['Plus un geste !','Gong ! On ne bouge plus !','Statues !','Plus un geste !'];
/* quand la lumière revient : [titre, phrase] */
const VERDICTS=[
  ['La lumière revient','L’ombre pâlit… Il ne reste que vous sur l’écran.'],
  ['Qui dépasse ?','Un pied, une main, une oreille dans la lumière : pris !'],
  ['L’ombre s’efface','Regardez bien : qui s’est fait prendre par la lumière ?'],
  ['Lumière !','Tout ce qui brille n’est pas dans l’ombre.'],
  ['Le montreur d’ombres vérifie','Pas un orteil dans la lumière ? Vraiment ?'],
  ['On rallume','Les ombres ne mentent jamais : qui dépasse du trait ?']];
const PREMIER_VERDICT=['La lumière revient','L’ombre pâlit, son contour reste. Qui dépasse du trait est pris !'];
const SANS_GAGE=['Personne dans la lumière ? Saluez, artistes !','Tous dans l’ombre ? Chapeau, la troupe !','Rien ne dépasse ? Le public applaudit.'];

/* gages : pris dans la lumière, on joue l'ombre suivante avec un handicap. [pose dessinée, « À la prochaine ombre : … »] */
const GAGES=[
  ['cloche','à cloche-pied'],['tete','les mains sur la tête'],['recule','en marche arrière'],['crapaud','accroupi comme un crapaud'],
  ['pattes','à quatre pattes'],['nez','en te pinçant le nez'],['croises','les bras croisés'],['chasses','en pas chassés'],
  ['ralenti','au ralenti'],['oreille','en te tenant une oreille'],['deux','main dans la main avec un voisin'],['robot','en robot'],
  ['pointes','sur la pointe des pieds'],['dosados','dos à dos avec quelqu’un'],['dos','les mains dans le dos'],['singe','en singe, cris compris'],
  ['canard','en canard, coin-coin compris'],['avion','en avion, les bras écartés'],['pingouin','en pingouin'],['geant','à pas de géant'],
  ['souris','à pas de souris, sans un bruit'],['tourne','en tournant sur toi-même avant d’entrer']];
const PRIS='Pris dans la lumière ?';

/* le grand gage de la fin, pour celui ou celle qui a été le plus souvent dans la lumière : [pose dessinée, gage] */
const GRANDS_GAGES=[
  ['main','Fais une ombre avec tes mains devant le projecteur : les autres devinent l’animal.'],
  ['dragon','Refais le dragon à toi tout seul : traverse la pièce en ondulant.'],
  ['salut','Salue le public trois fois, comme une grande vedette.'],
  ['statue','Mime une ombre du spectacle : les autres devinent laquelle.'],
  ['crapaud','Fais la grenouille : trois bonds, et un coâ bien sonore.'],
  ['chasses','Fais le tour de l’écran en crabe, pinces en l’air.'],
  ['ralenti','Rejoue ta plus belle sortie de l’ombre, au ralenti.'],
  ['tete','Miaule ta chanson préférée : les autres doivent la reconnaître.'],
  ['geant','Annonce le prochain spectacle d’une grosse voix de géant.'],
  ['souris','Remercie chaque spectateur d’une toute petite voix de souris.']];
const FINAL={sous:'Le spectacle est fini',titre:'Saluez, artistes !',texte:'Tous face au public… et on s’incline bien bas.'};
const GRAND_GAGE={sous:'Le gage du montreur d’ombres',titre:'Qui a le plus traîné dans la lumière ?'};
const ENTRACTE={sous:'Entracte',titre:'Le théâtre rouvre bientôt',texte:'Un nouveau spectacle commence dans quelques instants, avec d’autres ombres.'};
