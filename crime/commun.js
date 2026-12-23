/* La scène de crime : tout ce que l'écran et les téléphones partagent.
   La pièce (le bureau d'Hector Magot, antiquaire) est une image calculée d'avance, vue de dessus. On y mesure tout en mètres,
   l'origine au centre de l'image, x vers la droite, y vers le bas. Les outils de la police scientifique s'y promènent.
   Une affaire, c'est six pistes : chacune se TROUVE avec un outil (lampe UV, détecteur de métaux, caméra thermique)
   et s'ANALYSE avec un autre (loupe, poudre à empreintes, kit ADN). Chaque analyse livre un fait sur le coupable,
   que l'on compare aux fichiers des six suspects, répartis entre les téléphones. */
const CRIME=(()=>{
const PI=Math.PI,TAU=PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
/* la pièce fait 7,5 m sur 5 ; l'image en montre 8,6 sur 5,73 (les murs autour) ; la caméra est à 16 m de haut */
const LX=3.75,LY=2.5,IW=8.6,IH=IW*2/3,HC=16;
/* un point de la pièce (x à droite, y vers le haut de l'image, z hauteur) là où on le voit dans l'image */
const P=(x,y,z=0)=>{const k=HC/(HC-z);return[+(x*k).toFixed(3),+(-y*k).toFixed(3)]};

/* ---------- les suspects ---------- */
const VICTIME='Hector Magot';
const SUSPECTS=[
 {id:'bruno',nom:'Bruno Lacasse',court:'Bruno',role:'Le neveu, joueur de poker',sexe:'H',
  mob:{argent:['Criblé de dettes de poker','Tonton refusait d’éponger ses 80 000 € de dettes de poker.'],jalousie:['Rayé du testament au profit du chat','Hector venait de le rayer du testament… au profit de son chat.'],chantage:['A revendu l’argenterie de famille','Hector savait qu’il avait revendu en douce l’argenterie de famille.']}},
 {id:'clarisse',nom:'Clarisse Vermeil',court:'Clarisse',role:'L’ex-épouse, galeriste',sexe:'F',
  mob:{argent:['Sa pension s’arrêtait le mois prochain','Sa pension s’arrêtait le mois prochain. Sa galerie aussi.'],jalousie:['N’a jamais digéré le divorce','Elle n’a jamais digéré qu’il garde le Monet… et le chien.'],chantage:['Sa galerie cache un secret','Il menaçait de révéler que la moitié de sa galerie vient d’une imprimante.']}},
 {id:'igor',nom:'Igor Blanchard',court:'Igor',role:'Le chauffeur',sexe:'H',
  mob:{argent:['Douze ans sans augmentation','Douze ans sans augmentation, et une prime de Noël en chocolats périmés.'],jalousie:['Remplacé par un chauffeur plus jeune','Hector venait de confier la Jaguar à un chauffeur plus jeune.'],chantage:['Sort la Jaguar la nuit','Hector avait découvert ses courses de nuit avec la Jaguar.']}},
 {id:'jade',nom:'Jade Marteau',court:'Jade',role:'La commissaire-priseuse rivale',sexe:'F',
  mob:{argent:['A perdu un vase à 2 millions','Hector lui avait soufflé le vase Ming à 2 millions, sous le marteau.'],jalousie:['Il lui raflait tous ses clients','Il lui raflait ses meilleurs clients, un par un, avec le sourire.'],chantage:['A vendu un faux à un ministre','Il savait qu’elle avait adjugé un faux Picasso à un ministre.']}},
 {id:'octave',nom:'Octave Dulac',court:'Octave',role:'L’associé, expert en tableaux',sexe:'H',
  mob:{argent:['A vidé la caisse de la boutique','Il avait vidé la caisse de la boutique pour ses week-ends à Monaco.'],jalousie:['Dans l’ombre d’Hector depuis 20 ans','Vingt ans d’expertises, et c’est Hector qui passait à la télé.'],chantage:['Ses certificats sont douteux','Hector avait compris que ses certificats sortaient de l’imprimante du salon.']}},
 {id:'solange',nom:'Solange Pinson',court:'Solange',role:'La gouvernante depuis 30 ans',sexe:'F',
  mob:{argent:['Payée au tarif de 1994','Trente ans de ménage, payés au tarif de 1994.'],jalousie:['Remplacée par un robot aspirateur','Hector venait d’acheter un robot aspirateur. Un affront.'],chantage:['Collectionne les petites cuillères','Hector avait retrouvé ses petites cuillères en argent… dans la chambre de Solange.']}}];

/* ---------- les outils ---------- */
const OUTILS={
 uv:{nom:'Lampe UV',la:'la lampe UV',cri:'LA LAMPE UV',coul:'#a98bff',cherche:1,vue:1.8,but:'Promène ta lampe : ce qui a été essuyé brille encore dans le noir.',d:'M7 21h6v-9l3-4V4H4v4l3 4z M4 8h12 M10 14v2.5 M20 4l1.6-1.6 M20.6 8H23 M20 12l1.6 1.6'},
 loupe:{nom:'Loupe',la:'la loupe',cri:'LA LOUPE',coul:'#ffe7a8',vue:1.25,but:'Va sur un indice numéroté qui réclame la loupe, puis fais la mise au point.',d:'M10.5 17a6.5 6.5 0 1 0 0-13a6.5 6.5 0 0 0 0 13z M15.3 15.3L21 21 M7.5 9a3.2 3.2 0 0 1 2.4-2'},
 det:{nom:'Détecteur de métaux',la:'le détecteur de métaux',cri:'LE DÉTECTEUR',coul:'#ffb53d',cherche:1,vue:1.8,but:'Promène le détecteur : plus ça sonne vite, plus tu approches d’un objet en métal.',d:'M20 2.5L10.5 13.5 M16.5 3.5l3.5 3 M3.5 17.5a4.5 3 0 1 0 9 0a4.5 3 0 1 0 -9 0 M17 14a5 5 0 0 1 0 7 M19.6 12a8.5 8.5 0 0 1 0 11'},
 poudre:{nom:'Poudre à empreintes',la:'la poudre à empreintes',cri:'LA POUDRE',coul:'#d6dde6',vue:1.25,but:'Va sur un indice numéroté qui réclame la poudre, puis frotte ton écran avec le pinceau.',d:'M21 3l-7.5 7.5 M11.5 8.5l4 4 M11.5 8.5c-3.2-.2-6.3 2.6-7.5 8c-.4 2.2 1 3.6 3 3.2c5-1 8-4 8.500-7.2z'},
 th:{nom:'Caméra thermique',la:'la caméra thermique',cri:'LA CAMÉRA THERMIQUE',coul:'#ff7a45',cherche:1,vue:1.8,but:'Cherche ce qui est encore chaud… et qui ne devrait pas l’être.',d:'M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z M12 9v8 M17.5 6h3 M17.5 10h2'},
 adn:{nom:'Kit ADN',la:'le kit ADN',cri:'LE KIT ADN',coul:'#58d8ea',vue:1.25,but:'Va sur un indice numéroté qui réclame le kit ADN, prélève, puis agite le tube.',d:'M7 2.5c0 6.5 10 6 10 12.500S7 17 7 21.5 M17 2.5c0 6.5-10 6-10 12.500s10 2 10 6.500 M8.300 6h7.400 M8.300 18.500h7.400 M9.500 12.200h5'}};
const ORDRE=['uv','loupe','det','poudre','th','adn'];
/* petits dessins au trait qui ne sont pas des outils */
const TRAITS_D={ok:'M4 12.5l5 5L20 6.5',croix:'M6 6l12 12M18 6L6 18',dossier:'M3 6.500a1.500 1.500 0 0 1 1.500-1.500h5l2 2.500h8a1.500 1.500 0 0 1 1.500 1.500v9.500a1.500 1.500 0 0 1-1.500 1.500h-15a1.500 1.500 0 0 1-1.500-1.500z',carnet:'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z M6 3v18 M10 8h5 M10 12h5 M10 16h3',cible:'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18z M12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6z M12 1v4 M12 19v4 M1 12h4 M19 12h4'};
const chemins=new Map();
function icone(c,nom,x,y,s,col,lw=2){const d=(OUTILS[nom]&&OUTILS[nom].d)||TRAITS_D[nom];if(!d)return;let p=chemins.get(nom);if(!p){p=new Path2D(d);chemins.set(nom,p)}
  c.save();c.translate(x,y);c.scale(s/24,s/24);c.translate(-12,-12);c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.stroke(p);c.restore()}
const svg=(nom,cl='')=>'<svg viewBox="0 0 24 24" class="'+cl+'" aria-hidden="true"><path d="'+((OUTILS[nom]&&OUTILS[nom].d)||TRAITS_D[nom]||'')+'"/></svg>';

/* ---------- les lieux de la pièce ---------- */
const LIEUX={
 fenetre:{p:P(1.1,2.34,.55),zone:'de la fenêtre ouverte',ou:'sur le rebord de la fenêtre'},
 radiateur:{p:P(-1.9,2.0,0),zone:'du radiateur',ou:'au pied du radiateur'},
 console:{p:P(-.08,2.28,.83),zone:'de la console, entre les fenêtres',ou:'sur la console'},
 echiquier:{p:P(-.55,1.5,0),zone:'de l’échiquier',ou:'sous l’échiquier'},
 vase:{p:P(-1.05,1.75,0),zone:'du vase brisé',ou:'dans la flaque du vase brisé'},
 globe:{p:P(-2.85,1.75,0),zone:'du globe',ou:'au pied du globe'},
 fauteuil:{p:P(-2.1,.5,.42),zone:'du fauteuil vide',ou:'entre les coussins du fauteuil'},
 table:{p:P(-2.42,-.45,.47),zone:'de la table basse',ou:'sur la table basse'},
 atre:{p:P(-2.95,-1.05,0),zone:'de la cheminée',ou:'dans les cendres, au bord de la cheminée'},
 manteau:{p:P(-3.5,-.1,1.28),zone:'de la cheminée',ou:'sur le marbre de la cheminée'},
 etagere:{p:P(-3.0,-2.02,0),zone:'de la bibliothèque du bas',ou:'au pied de la bibliothèque'},
 porte:{p:P(-.9,-1.72,.75),zone:'de la porte',ou:'sur la poignée de la porte'},
 seuil:{p:P(-.4,-2.1,0),zone:'de la porte',ou:'sur le seuil de la porte'},
 tapis1:{p:P(2.05,-1.45,0),zone:'du coin du grand tapis',ou:'sous le coin du grand tapis'},
 tapis2:{p:P(.6,.72,0),zone:'du bord du grand tapis',ou:'sous le bord du grand tapis'},
 bureau:{p:P(1.47,.1,.79),zone:'du bureau',ou:'au bord du bureau'},
 cendrier:{p:P(2.17,.08,.8),zone:'du bureau',ou:'dans le cendrier du bureau'},
 tiroir:{p:P(2.5,-.1,.6),zone:'du tiroir du bureau',ou:'au fond du tiroir ouvert'},
 corbeille:{p:P(3.3,1.05,.32),zone:'de la corbeille à papier',ou:'dans la corbeille à papier'},
 coffre:{p:P(2.96,1.3,.5),zone:'du coffre-fort',ou:'sur la porte du coffre-fort'},
 plante_n:{p:P(2.5,2.18,.3),zone:'de la plante, près du coffre',ou:'dans le pot de la plante'},
 plante_s:{p:P(3.32,-2.08,.3),zone:'de la plante du coin',ou:'dans le pot de la plante'},
 vitrine:{p:P(1.25,-2.12,1.1),zone:'de la vitrine brisée',ou:'sur la vitre de la vitrine'},
 eclats:{p:P(1.75,-1.62,0),zone:'des éclats de verre',ou:'parmi les éclats de verre'},
 livres:{p:P(2.9,-1.25,0),zone:'des livres tombés',ou:'sous les livres tombés'},
 sol_a:{p:P(1.0,-.1,0),zone:'du grand tapis',ou:'sur le grand tapis'},
 sol_b:{p:P(-.45,-1.85,0),zone:'du passage vers la porte',ou:'sur le parquet, vers la porte'},
 sol_c:{p:P(2.55,-.75,0),zone:'du parquet, derrière le bureau',ou:'sur le parquet, derrière le bureau'},
 sol_d:{p:P(.25,1.45,0),zone:'du parquet, sous la fenêtre',ou:'sur le parquet, sous la fenêtre'},
 sol_e:{p:P(-.95,-.3,0),zone:'du parquet, entre les deux tapis',ou:'sur le parquet, entre les deux tapis'}};

/* ---------- les neuf sortes de pistes : qui les trouve, qui les analyse, ce qu'elles disent ---------- */
const TYPES={
 pas:{ch:'uv',an:'loupe',trait:'semelle',nom:'Traces de pas',un:'des traces de pas effacées',lieux:[]},
 main:{ch:'uv',an:'poudre',trait:'empreinte',nom:'Trace de main',un:'une trace de main essuyée',lieux:['bureau','coffre','fenetre','vitrine','manteau','porte']},
 sang:{ch:'uv',an:'adn',trait:'groupe',nom:'Sang essuyé',un:'du sang essuyé',lieux:['eclats','sol_a','sol_b','sol_c','sol_d','sol_e']},
 bijou:{ch:'det',an:'loupe',trait:'bijou',nom:'Bijou perdu',un:'un bijou perdu',lieux:['tapis1','fauteuil','radiateur','echiquier','livres','tapis2']},
 cle:{ch:'det',an:'poudre',trait:'empreinte',nom:'Clé du coffre',un:'la clé du coffre, cachée',lieux:['plante_n','plante_s','globe','etagere','tiroir']},
 gomme:{ch:'det',an:'adn',trait:'sexe',nom:'Chewing-gum',un:'un chewing-gum dans son papier d’alu',lieux:['corbeille','vase','seuil','console','sol_e']},
 papier:{ch:'th',an:'loupe',trait:'mobile',nom:'Lettre brûlée',un:'une lettre brûlée, encore chaude',lieux:['atre','corbeille','cendrier']},
 torche:{ch:'th',an:'poudre',trait:'empreinte',nom:'Lampe torche',un:'une lampe torche encore chaude',lieux:['etagere','plante_s','livres','globe','fauteuil','echiquier']},
 megot:{ch:'th',an:'adn',trait:'sexe',nom:'Mégot',un:'un mégot encore chaud',lieux:['cendrier','table','fenetre','seuil','sol_d']}};
const GRILLE={uv:{loupe:'pas',poudre:'main',adn:'sang'},det:{loupe:'bijou',poudre:'cle',adn:'gomme'},th:{loupe:'papier',poudre:'torche',adn:'megot'}};
const RECIT=['pas','megot','gomme','papier','main','cle','sang','bijou','torche'];
const TRAITS={
 semelle:{titre:'Registre des chaussures',quoi:'Semelles',val:{chevrons:'À chevrons',pastilles:'À pastilles',vagues:'À vagues'}},
 empreinte:{titre:'Fichier des empreintes',quoi:'Empreintes',val:{arc:'En arc',boucle:'En boucle',tourbillon:'En tourbillon'}},
 groupe:{titre:'Dossiers médicaux',quoi:'Groupes sanguins',val:{A:'Groupe A',B:'Groupe B',O:'Groupe O'}},
 bijou:{titre:'Inventaire des bijoux',quoi:'Bijoux',val:{manchette:'Boutons de manchette',creole:'Boucles d’oreilles',chevaliere:'Chevalière'}},
 mobile:{titre:'Rumeurs du quartier',quoi:'Mobiles',val:{argent:'Argent',jalousie:'Jalousie',chantage:'Chantage'}}};
const REGISTRES=Object.keys(TRAITS);
/* ce qu'une analyse apprend : t = sorte de fait, v = le fait en gros, l = la phrase entière */
function fait(type,val,dud){const tr=TYPES[type].trait;
  if(tr==='semelle')return{t:'Semelle',v:TRAITS.semelle.val[val].toUpperCase(),l:'Le coupable porte des semelles '+TRAITS.semelle.val[val].toLowerCase()+'.'};
  if(tr==='empreinte')return dud?{t:'Empreinte',v:'CELLE D’HECTOR',l:'C’est l’empreinte de la victime : fausse piste.',dud:1}:{t:'Empreinte',v:TRAITS.empreinte.val[val].toUpperCase(),l:'Le coupable a une empreinte '+TRAITS.empreinte.val[val].toLowerCase()+'.'};
  if(tr==='groupe')return{t:'Sang',v:'GROUPE '+val,l:'Le coupable est du groupe sanguin '+val+'.'};
  if(tr==='sexe')return dud?{t:'ADN',v:'CELUI D’HECTOR',l:'C’est l’ADN de la victime : fausse piste.',dud:1}:{t:'ADN',v:val==='F'?'UNE FEMME':'UN HOMME',l:'Le coupable est '+(val==='F'?'une femme':'un homme')+'.'};
  if(tr==='bijou')return{t:'Bijou',v:{manchette:'BOUTON DE MANCHETTE',creole:'BOUCLE D’OREILLE',chevaliere:'CHEVALIÈRE'}[val],l:'Le coupable a perdu '+{manchette:'un bouton de manchette',creole:'une boucle d’oreille',chevaliere:'sa chevalière'}[val]+'.'};
  return{t:'Mobile',v:TRAITS.mobile.val[val].toUpperCase(),l:'Le mobile du crime : '+{argent:'une histoire d’argent',jalousie:'la jalousie',chantage:'un chantage'}[val]+'.'}}
/* la reconstitution : une phrase par piste, dans l'ordre du récit */
function recit(p){const ou=LIEUX[p.lieu]?LIEUX[p.lieu].ou:'',f=fait(p.type,p.val,p.dud),fin=p.dud?' Mais c’était '+(TYPES[p.type].trait==='sexe'?'l’ADN':'l’empreinte')+' d’Hector lui-même.':'';
  switch(p.type){
   case 'pas':return'Quelqu’un traverse la pièce à pas de loup. Ses semelles : '+f.v.toLowerCase()+'.';
   case 'megot':return'Une cigarette, fumée en attendant, écrasée '+ou+'.'+(p.dud?fin:' Dessus, l’ADN d’'+f.v.toLowerCase()+'.');
   case 'gomme':return'Un chewing-gum mâché nerveusement, puis caché '+ou+'.'+(p.dud?fin:' Dessus, l’ADN d’'+f.v.toLowerCase()+'.');
   case 'papier':return'Une lettre brûlée à la hâte '+ou+'. On y lit encore le mobile : '+f.v.toLowerCase()+'.';
   case 'main':return'Une main gantée de rien du tout s’appuie '+ou+'.'+(p.dud?fin:' Empreinte '+TRAITS.empreinte.val[p.val].toLowerCase()+'.');
   case 'cle':return'La clé du coffre, cachée '+ou+'.'+(p.dud?fin:' Dessus, une empreinte '+TRAITS.empreinte.val[p.val].toLowerCase()+'.');
   case 'sang':return'Une coupure au verre de la vitrine : du sang '+ou+', vite essuyé. '+f.v.charAt(0)+f.v.slice(1).toLowerCase().replace(/ (\w)$/,(m,a)=>' '+a.toUpperCase())+'.';
   case 'bijou':return'Dans la bagarre, un bijou roule '+ou+' : '+{manchette:'un bouton de manchette',creole:'une boucle d’oreille',chevaliere:'une chevalière'}[p.val]+'.';
   default:return'Une lampe torche encore chaude, jetée '+ou+' dans la fuite.'+(p.dud?fin:' Dessus, une empreinte '+TRAITS.empreinte.val[p.val].toLowerCase()+'.')}}

/* ---------- les fausses alertes : ce que les outils trouvent aussi, et qui ne sert à rien ---------- */
const LEURRES=[
 {o:'uv',p:P(-3.25,1.2,.76),g:'tonic',t:'Du tonic. La quinine brille aux UV : rien de criminel, sauf le goût.'},
 {o:'uv',p:P(2.62,1.5,0),g:'billets',t:'Les billets brillent : c’est leur fil de sécurité. Ils sont vrais, eux.'},
 {o:'uv',p:P(2.75,-2.05,0),g:'pipi',t:'Pipi de chat. Ancien. On ne prélève pas.'},
 {o:'det',p:P(-1.9,2.36,.3),f:1,r:1.15,t:'Signal énorme… C’est le radiateur en fonte.'},
 {o:'det',p:P(1.1,-1.48,.05),f:.9,r:.8,t:'La statuette en bronze. Celle-là, on l’avait vue.'},
 {o:'det',p:P(3.4,1.85,.9),f:1,r:1.2,t:'Le coffre-fort : 300 kilos d’acier. Bravo, le détecteur.'},
 {o:'det',p:P(-3.24,.35,.3),f:.8,r:.7,t:'Le tisonnier de la cheminée. Fausse alerte.'},
 {o:'det',p:P(-1.2,-1.72,.14),f:.85,r:.75,t:'La mallette de la police. C’est la vôtre.'},
 {o:'det',p:P(.25,-1.42,0),f:.6,r:.5,t:'Une pièce de 2 centimes sous le tapis. La fortune attendra.'},
 {o:'det',p:P(-1.5,-.95,0),f:.6,r:.5,t:'Une capsule de bière. Hector buvait du champagne, pourtant.'},
 {o:'th',p:P(-3.25,-.6,.3),a:1.1,r:.75,t:'La cheminée : 300 degrés. Sans blague.'},
 {o:'th',p:P(-2.05,-1.66,.56),a:.42,r:.24,t:'37 degrés et ça ronronne : c’est le chat. Il a tout vu, il ne dira rien.'},
 {o:'th',p:P(1.54,-.27,1.05),a:.5,r:.2,t:'L’ampoule de la lampe du bureau. Elle chauffe, c’est son métier.'},
 {o:'th',p:P(-1.9,2.36,.4),a:.38,r:.38,rx:1.7,t:'Le radiateur. Il fait de son mieux, la fenêtre est ouverte.'},
 {o:'th',p:P(.35,-2.02,1.27),a:.75,r:.22,t:'Votre propre projecteur. Brûlant.'},
 {o:'th',p:P(-3.3,.62,1.1),a:.5,r:.22},{o:'th',p:P(3.6,1.25,1.1),a:.42,r:.18},{o:'th',p:P(-.7,2.3,1.1),a:.42,r:.18},
 {o:'th',p:P(1.1,2.3,.6),a:-.16,r:.7}];
/* le chemin du coupable, pour les traces de pas : deux variantes */
const CHEMINS=[
 {txt:'par la fenêtre',pts:[P(1.1,2.15),P(.95,1.4),P(.55,.55),P(.3,-.15),P(.9,-.35),P(1.25,.3),P(1.35,1.35),P(2.2,1.75),P(2.75,1.6),P(1.9,1.72),P(.9,1.1),P(.1,.2),P(-.35,-.9),P(-.6,-1.75),P(-.6,-2.25)]},
 {txt:'par la porte',pts:[P(-.6,-2.25),P(-.5,-1.5),P(-.15,-1.0),P(.35,-.75),P(.95,-.95),P(1.45,-1.55),P(1.7,-1.8),P(1.5,-1.2),P(1.2,-.3),P(1.05,.6),P(1.0,1.5),P(1.1,2.15)]}];
/* les pas le long d'un chemin : [x, y, direction, pied] tous les 38 cm */
function pasDe(ch){const L=[];let reste=.2,pied=1;const pts=CHEMINS[ch].pts;for(let i=0;i<pts.length-1;i++){const[ax,ay]=pts[i],[bx,by]=pts[i+1],d=Math.hypot(bx-ax,by-ay),an=Math.atan2(by-ay,bx-ax);let s=reste;
    while(s<d){const k=s/d,nx=-Math.sin(an),ny=Math.cos(an);L.push([+(mix(ax,bx,k)+nx*.09*pied).toFixed(3),+(mix(ay,by,k)+ny*.09*pied).toFixed(3),+an.toFixed(2),pied]);pied=-pied;s+=.38}reste=s-d}return L}

/* ---------- le tirage d'une affaire ---------- */
function tire(R=Math.random){const pris=L=>L[R()*L.length|0],mel=L=>{L=L.slice();for(let i=L.length-1;i>0;i--){const j=R()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
  const CH=['uv','det','th'],AN=['loupe','poudre','adn'],s=pris([[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]),types=[];
  CH.forEach((c,i)=>AN.forEach((a,j)=>{if(s[i]!==j)types.push(GRILLE[c][a])}));
  /* fausses pistes : des deux empreintes une seule est celle du coupable ; de deux ADN « homme ou femme », un seul aussi */
  const dud=new Set(),emp=types.filter(t=>TYPES[t].trait==='empreinte'),sx=types.filter(t=>TYPES[t].trait==='sexe');
  if(emp.length>1)dud.add(pris(emp));if(sx.length>1)dud.add(pris(sx));
  const utiles=[...new Set(types.filter(t=>!dud.has(t)).map(t=>TYPES[t].trait))];
  /* le coupable, et trois « presque coupables » : chaque fait en innocente un et en laisse deux, il faut donc croiser */
  const coupable=R()*6|0,autres=mel([0,1,2,3,4,5].filter(i=>i!==coupable));let trio;
  if(utiles.includes('sexe')){const memes=autres.filter(i=>SUSPECTS[i].sexe===SUSPECTS[coupable].sexe),diff=autres.filter(i=>SUSPECTS[i].sexe!==SUSPECTS[coupable].sexe);trio=[memes[0],memes[1],diff[0]]}else trio=autres.slice(0,3);
  const paires=[[trio[0],trio[1]],[trio[0],trio[2]],[trio[1],trio[2]]],reste=mel(utiles.filter(t=>t!=='sexe')),donne={};
  let libres=utiles.includes('sexe')?[1,2]:[0,1,2];libres=mel(libres);
  reste.forEach((t,i)=>{donne[t]=i<libres.length?paires[libres[i]]:pris(paires)});
  const traits={};
  for(const t of REGISTRES){const V=mel(Object.keys(TRAITS[t].val)),T=Array(6).fill(null);
    if(donne[t]){T[coupable]=V[0];for(const i of donne[t])T[i]=V[0];const R3=mel([V[1],V[1],V[2]]);let k=0;for(let i=0;i<6;i++)if(T[i]===null)T[i]=R3[k++]}
    else{const R6=mel([V[0],V[0],V[1],V[1],V[2],V[2]]);for(let i=0;i<6;i++)T[i]=R6[i]}
    traits[t]=T}
  const victime={empreinte:pris(Object.keys(TRAITS.empreinte.val))};
  /* où sont les pistes : jamais deux au même endroit, ni à moins de 80 cm l'une de l'autre */
  const chemin=types.includes('pas')?R()*CHEMINS.length|0:-1,pas=chemin<0?[]:pasDe(chemin);let pistes=null;
  for(let essai=0;essai<200&&!pistes;essai++){const L=[];let ok=true;
    for(const type of mel(types)){let x,y,lieu='',k=-1;
      if(type==='pas'){k=3+(R()*(pas.length-6)|0);[x,y]=pas[k]}else{lieu=pris(TYPES[type].lieux);[x,y]=LIEUX[lieu].p}
      if(L.some(q=>Math.hypot(q.x-x,q.y-y)<.8||(lieu&&q.lieu===lieu))){ok=false;break}
      const tr=TYPES[type].trait,d=dud.has(type),val=tr==='sexe'?(d?'H':SUSPECTS[coupable].sexe):d?victime.empreinte:traits[tr][coupable];
      L.push({type,lieu,x,y,k,val,dud:d?1:0,e:0,n:0,par:'',an:''})}
    if(ok)pistes=L}
  pistes.sort((a,b)=>RECIT.indexOf(a.type)-RECIT.indexOf(b.type));pistes.forEach((p,i)=>p.i=i);
  return{coupable,trio,traits,victime,chemin,pistes,utiles,mobile:traits.mobile[coupable]}}
/* les suspects que les faits déjà établis n'innocentent pas */
function restants(A,faits){return[0,1,2,3,4,5].filter(i=>faits.every(p=>p.dud||(TYPES[p.type].trait==='sexe'?SUSPECTS[i].sexe===p.val:A.traits[TYPES[p.type].trait][i]===p.val)))}

/* ---------- dessins : empreintes, semelles, bijoux, lettre brûlée ---------- */
/* un générateur à graine, pour que la même empreinte soit la même partout */
const alea=g=>()=>{g=(g*1664525+1013904223)>>>0;return g/4294967296};
function empreinte(c,type,cx,cy,h,col,g=7){const r=alea(g),w=h*.72;c.save();c.translate(cx,cy);c.beginPath();c.ellipse(0,0,w/2,h/2,0,0,TAU);c.clip();c.strokeStyle=col;c.lineWidth=h*.017;c.lineCap='round';
  const trait=pts=>{c.beginPath();let on=false;pts.forEach(([x,y],i)=>{if(r()<.035){on=false;return}if(!on){c.moveTo(x,y);on=true}else c.lineTo(x,y)});c.stroke()};
  if(type==='tourbillon'){for(let k=0;k<17;k++){const a=h*(.022+k*.036),pts=[];for(let i=0;i<=60;i++){const t=i/60*TAU+k;pts.push([Math.cos(t)*a*.82+Math.sin(t*2+k)*h*.004,h*.04+Math.sin(t)*a])}trait(pts)}}
  else if(type==='boucle'){c.rotate(-.42);for(let k=0;k<17;k++){const a=h*(.02+k*.036),pts=[];for(let i=0;i<=20;i++)pts.push([-a,h*.75-i/20*(h*.75+h*.02)]);for(let i=0;i<=24;i++){const t=PI+i/24*PI;pts.push([Math.cos(t)*a,-h*.02+Math.sin(t)*a*1.15])}for(let i=0;i<=20;i++)pts.push([a,-h*.02+i/20*(h*.77)]);trait(pts)}}
  else{for(let k=0;k<22;k++){const y0=h*.62-k*h*.052,am=h*(.05+.3*Math.exp(-(((k-7)/5.5)**2))),pts=[];for(let i=0;i<=44;i++){const x=(i/44-.5)*w*1.1;pts.push([x,y0-am*Math.exp(-((x/(w*.26))**2))])}trait(pts)}}
  c.restore()}
/* le contour d'une semelle, pointe vers le haut, longueur 1 */
function semelleTrace(c){c.beginPath();c.moveTo(0,-.5);c.bezierCurveTo(.2,-.5,.21,-.16,.15,.0);c.bezierCurveTo(.12,.08,.115,.14,.13,.2);c.bezierCurveTo(.16,.4,.12,.5,0,.5);c.bezierCurveTo(-.12,.5,-.14,.4,-.11,.2);c.bezierCurveTo(-.1,.14,-.1,.08,-.13,0);c.bezierCurveTo(-.2,-.16,-.19,-.5,0,-.5);c.closePath()}
function semelle(c,type,cx,cy,l,ang,col,pied=1,net=1){c.save();c.translate(cx,cy);c.rotate(ang);c.scale(l*pied,l);semelleTrace(c);c.globalAlpha*=.16+.1*net;c.fillStyle=col;c.fill();c.globalAlpha/=.16+.1*net;c.clip();c.strokeStyle=col;c.fillStyle=col;c.lineWidth=.022;c.globalAlpha*=.45+.55*net;
  const zones=[[-.5,.03],[.16,.5]];
  for(const[y0,y1] of zones){c.save();c.beginPath();c.rect(-.3,y0+.02,.6,y1-y0-.04);c.clip();
    if(type==='chevrons'){for(let y=y0-.1;y<y1+.1;y+=.07){c.beginPath();c.moveTo(-.25,y+.08);c.lineTo(0,y);c.lineTo(.25,y+.08);c.stroke()}}
    else if(type==='pastilles'){for(let j=0,y=y0+.045;y<y1;y+=.075,j++)for(let x=-.21+(j%2)*.035;x<.25;x+=.07){c.beginPath();c.arc(x,y,.021,0,TAU);c.fill()}}
    else{for(let y=y0+.02;y<y1+.05;y+=.062){c.beginPath();for(let x=-.25;x<=.25;x+=.02)c.lineTo(x,y+Math.sin(x*26)*.018);c.stroke()}}
    c.restore()}
  c.restore()}
function bijou(c,type,cx,cy,s){c.save();c.translate(cx,cy);const or=c.createLinearGradient(-s/2,-s/2,s/2,s/2);or.addColorStop(0,'#fff3c4');or.addColorStop(.45,'#e0aa48');or.addColorStop(1,'#8a5a1c');c.strokeStyle=or;c.fillStyle=or;c.lineCap='round';
  if(type==='creole'){c.lineWidth=s*.09;c.beginPath();c.arc(0,s*.06,s*.33,-PI/2+.35,TAU-PI/2-.12);c.stroke();c.lineWidth=s*.03;c.beginPath();c.moveTo(s*.1,-s*.27);c.lineTo(s*.02,-s*.42);c.stroke();c.beginPath();c.arc(0,s*.39,s*.055,0,TAU);c.fill()}
  else if(type==='chevaliere'){c.lineWidth=s*.085;c.beginPath();c.ellipse(0,s*.1,s*.3,s*.27,0,0,TAU);c.stroke();c.beginPath();c.ellipse(0,-s*.2,s*.24,s*.17,0,0,TAU);c.fill();c.fillStyle='#5a3a10';c.font='700 '+s*.2+'px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.fillText('?',0,-s*.19)}
  else{c.rotate(-.5);c.beginPath();c.ellipse(-s*.17,0,s*.2,s*.2,0,0,TAU);c.fill();c.lineWidth=s*.06;c.beginPath();c.moveTo(-s*.02,0);c.lineTo(s*.2,0);c.stroke();c.beginPath();c.roundRect(s*.2,-s*.14,s*.09,s*.28,s*.03);c.fill();c.fillStyle='#17335e';c.beginPath();c.ellipse(-s*.17,0,s*.12,s*.12,0,0,TAU);c.fill()}
  c.restore()}
const LETTRES={argent:['…tu me dois encore','80 000 euros.','Plus un centime,','tu entends ?…'],jalousie:['…tu en préfères','un autre que moi.','Je ne le','supporterai pas…'],chantage:['…je sais tout.','Si tu parles,','tu le regretteras','toute ta vie…']};
function lettre(c,mobile,cx,cy,s,g=3){const r=alea(g+11);c.save();c.translate(cx,cy);c.rotate(-.12);const pts=[];for(let i=0;i<34;i++){const a=i/34*TAU,q=s*(.42+.1*r())*(1+.12*Math.sin(a*3+1));pts.push([Math.cos(a)*q*1.15,Math.sin(a)*q*.9])}
  const forme=k=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*k,y*k):c.moveTo(x*k,y*k));c.closePath()};
  forme(1);c.fillStyle='#17100a';c.fill();forme(.93);c.fillStyle='#5a3a1c';c.fill();forme(.84);c.fillStyle='#e9dcc0';c.fill();c.save();forme(.84);c.clip();
  c.fillStyle='#2a2440';c.font='italic 600 '+s*.086+'px Georgia,"Times New Roman",serif';c.textAlign='center';c.textBaseline='middle';LETTRES[mobile].forEach((l,i)=>c.fillText(l,0,(i-1.5)*s*.135,s*.78));c.restore();c.restore()}
/* la couleur d'une chaleur (0 = froid, 1 = brûlant), façon caméra thermique */
const PAL=[[0,0,0,18],[.16,34,6,96],[.36,132,22,132],[.56,226,62,48],[.78,255,170,30],[1,255,252,226]];
function chaleur(v){v=clamp(v,0,1);for(let i=1;i<PAL.length;i++)if(v<=PAL[i][0]){const a=PAL[i-1],b=PAL[i],k=(v-a[0])/(b[0]-a[0]);return[mix(a[1],b[1],k),mix(a[2],b[2],k),mix(a[3],b[3],k)]}return[255,252,226]}
const degres=h=>Math.round(14+26*clamp(h,0,1.2)+300*Math.max(0,h-.45)**2);
const CHAUD={torche:[.4,.15],megot:[.52,.08],papier:[.6,.13]};
/* la pièce vue par la caméra thermique : une petite image (les vraies sont floues aussi), et le tableau des chaleurs pour lire la température */
function thermique(img,A,l=430){const h=Math.round(l/1.5),cv=document.createElement('canvas');cv.width=l;cv.height=h;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0,l,h);const d=c.getImageData(0,0,l,h),T=new Float32Array(l*h);
  for(let i=0;i<l*h;i++)T[i]=.1+.16*(d.data[i*4]*.3+d.data[i*4+1]*.5+d.data[i*4+2]*.2)/255;
  const tache=(x,y,a,r,rx=1)=>{const px=(x/IW+.5)*l,py=(y/IH+.5)*h,rp=r/IW*l,R=Math.ceil(rp*2.6*rx);for(let j=Math.max(0,py-R|0);j<Math.min(h,py+R);j++)for(let i=Math.max(0,px-R|0);i<Math.min(l,px+R);i++){const q=((i-px)/rx)**2+(j-py)**2;T[j*l+i]+=a*Math.exp(-q/(rp*rp))}};
  for(const s of LEURRES)if(s.o==='th')tache(s.p[0],s.p[1],s.a,s.r,s.rx||1);
  if(A)for(const p of A.pistes)if(CHAUD[p.type]&&p.e<2)tache(p.x,p.y,CHAUD[p.type][0],CHAUD[p.type][1]);
  for(let i=0;i<l*h;i++){const[r,g,b]=chaleur(T[i]);d.data[i*4]=r;d.data[i*4+1]=g;d.data[i*4+2]=b}c.putImageData(d,0,0);
  return{cv,lit:(x,y)=>{const i=clamp(Math.round((x/IW+.5)*l),0,l-1),j=clamp(Math.round((y/IH+.5)*h),0,h-1);return T[j*l+i]}}}
/* ce qui brille sous la lampe UV, sur un calque transparent de toute la pièce (ppm pixels par mètre) */
function calqueUV(A,ppm=150){const cv=document.createElement('canvas');cv.width=Math.round(IW*ppm);cv.height=Math.round(IH*ppm);const c=cv.getContext('2d');c.setTransform(ppm,0,0,ppm,cv.width/2,cv.height/2);c.lineCap='round';
  const lueur=(col,b)=>{c.shadowColor=col;c.shadowBlur=b*ppm};
  for(const s of LEURRES){if(s.o!=='uv')continue;const[x,y]=s.p;c.save();c.translate(x,y);
    if(s.g==='tonic'){lueur('#7fdcff',.12);c.fillStyle='#c8f4ff';c.beginPath();c.arc(-.02,-.21,.04,0,TAU);c.fill();c.beginPath();c.arc(.1,.12,.035,0,TAU);c.fill()}
    else if(s.g==='billets'){lueur('#9dff6a',.05);c.strokeStyle='#c8ff9a';c.lineWidth=.012;for(let i=0;i<7;i++){const a=i*2.3,px=Math.cos(i*1.7)*.26,py=Math.sin(i*2.9)*.3;c.beginPath();c.moveTo(px-Math.cos(a)*.06,py-Math.sin(a)*.06);c.lineTo(px+Math.cos(a)*.06,py+Math.sin(a)*.06);c.stroke()}}
    else{lueur('#e6ff5a',.1);c.fillStyle='rgba(226,255,96,.75)';c.beginPath();for(let i=0;i<=24;i++){const a=i/24*TAU,q=.16+.05*Math.sin(a*3)+.03*Math.sin(a*5+1);c.lineTo(Math.cos(a)*q*1.3,Math.sin(a)*q)}c.fill();c.beginPath();c.arc(.28,.1,.035,0,TAU);c.fill();c.beginPath();c.arc(.36,.2,.02,0,TAU);c.fill()}
    c.restore()}
  if(!A)return cv;
  if(A.chemin>=0){const L=pasDe(A.chemin),sem=A.traits.semelle[A.coupable],net=A.pistes.find(p=>p.type==='pas');lueur('#5fd2ff',.05);
    L.forEach(([x,y,an,pied],i)=>{const n=net&&net.k===i;c.globalAlpha=n?1:.38+.3*Math.sin(i*2.7)**2;semelle(c,sem,x,y,.29,an+PI/2,n?'#d6f6ff':'#7fd8ff',pied,n?1:.25)});c.globalAlpha=1}
  for(const p of A.pistes){c.save();c.translate(p.x,p.y);
    if(p.type==='main'){lueur('#62e0ff',.09);c.fillStyle='rgba(170,240,255,.85)';c.rotate(p.i*1.3+.4);c.beginPath();c.ellipse(0,.02,.05,.06,0,0,TAU);c.fill();for(let i=0;i<5;i++){const a=-PI/2+(i-2)*.36+(i===0?-.5:0),l=i===0?.07:.1;c.beginPath();c.ellipse(Math.cos(a)*(.05+l/2),.0+Math.sin(a)*(.06+l/2),.014,l/2,a+PI/2,0,TAU);c.fill()}
      c.globalAlpha=.4;c.strokeStyle='#aaf0ff';c.lineWidth=.03;for(let i=0;i<3;i++){c.beginPath();c.moveTo(-.04+i*.04,.08);c.lineTo(.05+i*.05,.24);c.stroke()}}
    else if(p.type==='sang'){lueur('#6ab8ff',.08);c.fillStyle='rgba(190,225,255,.9)';const r=alea(p.i*7+3);for(let i=0;i<9;i++){const a=r()*TAU,q=r()*.14;c.beginPath();c.arc(Math.cos(a)*q,Math.sin(a)*q,.012+r()*.03,0,TAU);c.fill()}
      c.globalAlpha=.35;c.strokeStyle='#bfe1ff';c.lineWidth=.07;c.beginPath();c.moveTo(-.16,.05);c.quadraticCurveTo(0,-.1,.2,.06);c.stroke()}
    c.restore()}
  return cv}

return{PI,TAU,clamp,mix,LX,LY,IW,IH,P,VICTIME,SUSPECTS,OUTILS,ORDRE,LIEUX,TYPES,GRILLE,RECIT,TRAITS,REGISTRES,LEURRES,CHEMINS,CHAUD,pasDe,tire,restants,fait,recit,icone,svg,alea,empreinte,semelle,bijou,lettre,chaleur,degres,thermique,calqueUV}})();
if(typeof module!=='undefined')module.exports=CRIME;
