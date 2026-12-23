/* La disparue du lac : l'affaire. Ce fichier est lu par l'écran et par les téléphones.
   Quatre suspects, quatre chapitres, et une vérité tirée au sort à chaque partie : X (0 à 3) est la personne que Solène fuyait.
   Les pièces dont le nom finit par un chiffre ou par _ok / _ko changent avec X ; les autres sont toujours les mêmes. */

const SUSPECTS=[
 {cle:'yann',n:'Yann Le Goff',c:'Yann',f:0,r:'Loueur de barques et de pédalos, 27 ans',lien:'L’ex-fiancé de Solène',
  alibi:'« J’étais au hangar à bateaux jusqu’à minuit. Je rentrais les pédalos. »',faux:'Yann n’était pas au hangar : deux clients n’y ont trouvé personne.',
  dechet:'de l’huile de moteur',
  mobile:'Chaque nuit, Yann vidait dans le lac l’huile de vidange de ses bateaux : la déchetterie lui prenait 85 francs par jerrican. Solène l’a photographié. Il voulait la pellicule.',
  secret:'Yann ne cachait qu’une chose : le loueur de barques ne savait pas nager. Il prenait des cours en cachette, à la piscine de Vallorgue.'},
 {cle:'mado',n:'Mado Ferrand',c:'Mado',f:1,r:'Patronne de la guinguette Chez Mado, 58 ans',lien:'Solène y servait le dimanche',
  alibi:'« Je n’ai pas quitté mon comptoir de la soirée. »',faux:'Mado n’était pas derrière son comptoir : la caisse est restée fermée pendant tout le feu d’artifice.',
  dechet:'de l’huile de friture',
  mobile:'La friture de Mado, c’était cent litres d’huile par semaine, qui finissaient au fond du lac, la nuit, en barque. Solène l’a photographiée. Mado voulait la pellicule.',
  secret:'Mado ne cachait qu’une chose : sa célèbre friture du lac sortait tout droit du congélateur.'},
 {cle:'gerard',n:'Gérard Lantier',c:'Gérard',f:0,r:'Maire de Brumeval, patron des Tanneries Lantier, 54 ans',lien:'Il présidait la fête du lac',
  alibi:'« J’étais sur la digue. C’est moi qui ai donné le signal du feu d’artifice. »',faux:'Le maire n’était pas sur la digue : la radio l’a cherché partout, c’est l’artificier qui a lancé le feu.',
  dechet:'des produits de tannerie',
  mobile:'Les Tanneries Lantier se débarrassaient de leurs bains de chrome dans le lac, la nuit, pour ne pas payer leur traitement. Le maire tenait les rames lui-même. Solène l’a photographié.',
  secret:'Monsieur le maire ne cachait qu’une chose : il écrivait des romans d’amour, sous le nom de Barbara de Brumeval.'},
 {cle:'bruno',n:'Bruno Sauvage',c:'Bruno',f:0,r:'Gardien du barrage, 45 ans',lien:'C’est lui qui a retrouvé la barque',
  alibi:'« J’étais de ronde au barrage. Je pointe toutes les demi-heures. »',faux:'Bruno n’était pas de ronde : sa carte n’est pointée ni à 23 h 30, ni à minuit.',
  dechet:'de l’huile de transformateur',
  mobile:'On payait Bruno pour faire disparaître les vieux fûts de pyralène du barrage. Il les coulait près de l’île, là où personne ne plonge. Solène l’a photographié.',
  secret:'Bruno ne cachait qu’une chose : chaque nuit, il écrivait un poème d’amour à Mado. Il y en avait 212. Il n’en a envoyé aucun.'}];

/* Le récit du début, étape par étape, et celui de la nuit du 15 août (affichés sur l'écran et sur les téléphones) */
const INTRO=['Brumeval, de nos jours. On vide le lac pour réparer le barrage.',
 'Dans la vase, près de l’île, les ouvriers trouvent un bidon étanche. Dedans : des photos, des lettres, des cassettes.',
 'Trente ans plus tôt. 15 août 1996, fête du lac. Pendant le feu d’artifice, Solène Aubry, 23 ans, monitrice de voile, disparaît.',
 'Au matin, sa barque dérive, vide. Quatre personnes sont interrogées. L’affaire est classée en 1998.',
 'Ce soir, vous rouvrez le dossier. Chacun reçoit des pièces différentes : racontez aux autres ce que vous voyez, lisez, entendez.'];
const recitNuit=x=>'À 23 h 30, '+SUSPECTS[x].c+' attendait Solène au ponton. Elle n’est jamais venue : elle avait coulé ses preuves, laissé partir sa barque, et marché jusqu’à la gare. '+SUSPECTS[x].c+' l’a crue noyée. Comme tout le monde.';

/* Où sont les choses sur la grande image (repère du lac : x de -14 à 14, y de -9,9 à 8,7) */
const LIEUX={ponton:[-2.6,-3.5],guinguette:[-5.2,-4.6],hangar:[1.0,-5.7],gare:[6.5,-6.8],village:[-0.9,3.75],barrage:[8.6,-.6],ile:[2.4,-.3],bidon:[3.35,-1.3],libellule:[3.55,-1.25],camping:[-9.4,-.8]};

const CHAPITRES=[
 {titre:'Le rendez-vous',q:'Où et quand Solène avait-elle rendez-vous, le soir de sa disparition ?',
  o:['Au ponton, à 23 h 30','Au hangar à bateaux, à 23 h 30','Au ponton, à minuit','Sur la digue, à 23 h'],bon:()=>0,
  pieces:()=>[['mot','affiche','campeur','ponton','repondeur'],[['dedicace',6]]],
  aide:'Le mot anonyme parle par énigmes. L’affiche de la fête dit quand le ciel s’allume, et un campeur a vu quelqu’un attendre.',
  fait:()=>'Rendez-vous au ponton à 23 h 30 : l’heure du feu d’artifice, quand tout Brumeval regarde le ciel.',
  pin:()=>['ponton','Rendez-vous','23 h 30']},
 {titre:'Ce qu’elle avait vu',q:'Solène avait surpris quelqu’un sur le lac, la nuit. Que jetait-on à l’eau ?',
  o:['De l’huile de moteur','De l’huile de friture','Des produits de tannerie','De l’huile de transformateur'],bon:x=>x,
  pieces:x=>[['futs'+x,'tri','journal'+x,'labo'+x,'menace'],[['surgeles',6]]],
  aide:'Comparez les récipients de la photo de Solène avec la fiche de la déchetterie.',
  fait:x=>'Quelqu’un vidait '+SUSPECTS[x].dechet+' dans le lac, la nuit. Solène l’a photographié… et on l’a menacée.',
  pin:x=>['bidon','On jetait ici',SUSPECTS[x].dechet]},
 {titre:'La barque vide',q:'Qu’est-il arrivé à Solène, cette nuit-là ?',
  o:['Elle s’est noyée par accident','On l’a poussée à l’eau','On l’a emmenée de force','Elle a organisé sa propre disparition'],bon:()=>3,
  pieces:()=>[['barque','salle','gare','adieu','pv','livret'],[['editeur',7]]],
  aide:'Une barque trop bien rangée, des cheveux coupés, un livret vidé, un premier train…',
  fait:()=>'Solène n’est jamais montée dans cette barque. Elle a coupé ses cheveux, pris ses économies, et le premier train.',
  pin:()=>['gare','Train de 5 h 47','une jeune femme aux cheveux courts']},
 {titre:'Quatre alibis',q:'Qui attendait Solène au ponton, à 23 h 30 ? Un des quatre n’était pas là où il le dit.',
  o:SUSPECTS.map(s=>s.n),bon:x=>x,suspects:1,acc:1,
  pieces:x=>[['cahier_'+(x===0?'ko':'ok'),'caisse_'+(x===1?'ko':'ok'),'direct_'+(x===2?'ko':'ok'),'ronde_'+(x===3?'ko':'ok')],[['piscine',5],['poeme',6]]],
  aide:'Cherchez ce qui cloche à 23 h 30 : un hangar vide, une caisse fermée, un maire introuvable ou une ronde sautée.',
  fait:x=>SUSPECTS[x].faux,
  pin:null}];

const GAGES=[
 'Danser la Macarena, tout de suite, sans musique.',
 'Imiter une barque qui dérive, d’un bout à l’autre de la pièce.',
 'Déclamer le poème de Bruno à son voisin de gauche, la main sur le cœur.',
 'Faire le chef de gare : annoncer le train de 5 h 47 avec la voix la plus nasillarde possible.',
 'Ramer jusqu’à la cuisine, assis par terre, et rapporter à boire aux autres.',
 'Imiter un pédalo en panne. À deux, c’est mieux.',
 'Présenter la météo du lac, façon Radio Brumeval.',
 'Faire le feu d’artifice : bruitages obligatoires, bouquet final compris.'];
const GRADES=[[12,'Brigade de légende'],[10,'Fins limiers'],[7,'Bons enquêteurs'],[4,'Stagiaires prometteurs'],[0,'Affaire résolue… de justesse']];
const APPEL=['« Allô ? Ici Solène Aubry.','Oui… la disparue du lac.','Il paraît que vous avez vidé le lac, et trouvé mon bidon.','Trente ans que j’attends ce coup de fil.','J’apprends la voile aux enfants, sur une île, en Bretagne.','Mon bateau s’appelle toujours La Libellule.','Merci, les enquêteurs. Et dites à Brumeval… que je rentre. »'];
/* à quelle seconde de la cassette de l'appel commence chaque phrase */
const APPEL_T=[.5,3,5.5,8.9,11.9,15.4,18],APPEL_FIN=23;

/* ---------- les pièces du dossier ---------- */
const D96='Dossier de 1996',BID='Retrouvé dans le bidon';
const CONT=['des jerricans','des bidons','deux gros fûts','trois petits fûts'],
 EAU=['l’eau faisait des reflets arc-en-ciel, et ça sentait le garage.','il y avait une nappe jaune, et ça sentait la frite froide. Je te jure, la frite.','l’eau était devenue bleu-vert, et ça sentait le cuir mouillé.','il y avait une pellicule épaisse, sans aucune odeur, et des poissons le ventre en l’air.'],
 LABO=['c’est bourré d’hydrocarbures, avec de la limaille de métal dedans','des graisses végétales cuites et recuites… et même des miettes de chapelure','du chrome, celui qu’on utilise pour traiter les peaux','des PCB, cette saleté qu’on mettait dans les gros appareils électriques'];
const pv=(num,date,corps,tampon='')=>`<div class="p-pv"><p class="tete">GENDARMERIE NATIONALE<br>Brigade de Brumeval</p><p class="num">Procès-verbal n° ${num} · ${date}</p>${corps}${tampon?`<span class="tampon">${tampon}</span>`:''}</div>`;
const ligne=(h,quoi,visa)=>`<tr><td>${h}</td><td>${quoi}</td><td>${visa}</td></tr>`;
const ticketL=(h,q,p)=>`<p><span>${h}</span><span>${q}</span><span>${p}</span></p>`;
const ronde=(h,ok)=>`<li class="${ok?'':'vide'}"><b>${h[0]}</b><span>${ok?h[1]:'non pointé'}</span></li>`;

const PIECES={
 /* chapitre 1 */
 mot:{t:'papier',nom:'Le mot anonyme',src:D96+' · trouvé dans son casier du club nautique',
  html:'<div class="p-mot"><p>CE SOIR,<br>QUAND LE CIEL S’ALLUMERA,<br>LÀ OÙ DORMENT LES BARQUES.</p><p>VIENS SEULE.</p><p>APPORTE LA PELLICULE.</p></div>'},
 affiche:{t:'photo',nom:'L’affiche de la fête',src:D96+' · décrochée du panneau du camping',img:'affiche',alt:'Une affiche rouge et bleue punaisée sur un panneau en bois : le programme de la fête du lac du jeudi 15 août 1996.'},
 campeur:{t:'papier',nom:'Le témoignage du campeur',src:D96,
  html:pv('96/0412','16 août 1996','<p>Audition de M. Roger PICHON, campeur, emplacement 14.</p><p>« Pendant le feu d’artifice, j’ai vu une silhouette au bout du ponton. Elle faisait les cent pas et regardait sa montre. Personne n’est venu la rejoindre. Au bouquet final, elle est repartie.</p><p>Un homme ou une femme ? Je ne saurais pas dire. J’avais bu deux pastis, notez-le. »</p>')},
 ponton:{t:'photo',nom:'Le ponton, la nuit',src:D96+' · photo des gendarmes, 16 août',img:'ponton',alt:'Un ponton en bois photographié au flash, de nuit. Des barques numérotées y sont amarrées, un panneau, une place vide.'},
 repondeur:{t:'cassette',nom:'Le répondeur de Solène',src:D96+' · saisi chez elle',son:'c1_repondeur',etiq:'Répondeur · 15 août',
  texte:'Le répondeur : « Vous avez un nouveau message. Aujourd’hui, à 22 h 50. »\nYann : « Solène, c’est Yann. Je t’ai vue filer du bal, avec ton ciré jaune. Tu vas retrouver qui, à cette heure-ci ? Bon. Je suis au hangar à bateaux. Je range les pédalos. Rappelle-moi. »'},
 dedicace:{t:'cassette',nom:'Radio Brumeval, 22 h 30',src:D96+' · enregistré par un auditeur',son:'c1_radio',etiq:'Radio Brumeval · 94.6',
  texte:'L’animatrice : « Radio Brumeval, 94.6 ! Il est 22 h 30, et la fête du lac bat son plein. Une dédicace de Yann, pour Solène : “Reviens, j’ai changé.” Allez, tout le monde sur la piste, chez Mado ! »'},
 /* chapitre 2 */
 tri:{t:'papier',nom:'La fiche de la déchetterie',src:D96+' · épinglée chez Solène',
  html:'<div class="p-tri"><h4>DÉCHETTERIE DE VALLORGUE</h4><p class="sous">Liquides dangereux : dépôt payant, 85 F par récipient</p><table><tr><td>Jerrican vert</td><td>huile de moteur</td></tr><tr><td>Bidon blanc carré</td><td>huile de friture</td></tr><tr><td>Fût bleu à bande jaune</td><td>bains de tannerie</td></tr><tr><td>Petit fût gris à éclair</td><td>huile de transformateur</td></tr></table><p class="slogan">Rien dans la nature, rien dans le lac !</p></div>'},
 menace:{t:'papier',nom:'La lettre de menace',src:BID+' · glissée sous sa porte le 12 août',
  html:'<div class="p-menace">'+['TU AS VU','CE QUE TU','N’AURAIS PAS','DÛ VOIR.','OUBLIE.','OU LE LAC','TE GARDERA.'].map((l,i)=>'<p>'+l.split(' ').map((m,j)=>`<span class="d${(i*3+j*5)%6}">${m}</span>`).join(' ')+'</p>').join('')+'</div>'},
 surgeles:{t:'papier',nom:'Un bon de livraison',src:D96+' · trouvé derrière la guinguette',
  html:'<div class="p-bon"><h4>SURGELÉS MARCEL</h4><p class="sous">Bon de livraison n° 0451 · 13 août 1996</p><p>Client : Mme FERRAND, guinguette Chez Mado</p><p>40 kg FRITURE D’ÉPERLANS SURGELÉE<br>6 sacs FRITES PRÉCUITES</p><p class="main">Livrer de nuit, par-derrière.<br>Discrétion SVP !!</p></div>'},
 /* chapitre 3 */
 piscine:{t:'papier',nom:'Une carte d’abonné',src:D96+' · tombée d’une poche, au hangar',
  html:'<div class="p-carte"><h4>PISCINE MUNICIPALE DE VALLORGUE</h4><p class="sous">Carte d’abonné n° 212 · été 1996</p><p><b>M. LE GOFF Yann</b></p><p>Cours de natation ADULTES DÉBUTANTS<br>Mardi et vendredi, 20 h · petit bain uniquement</p><p class="main">L’élève demande la plus grande discrétion.</p></div>'},
 poeme:{t:'papier',nom:'Un poème',src:D96+' · trouvé dans la salle des vannes, avec 211 autres',
  html:'<div class="p-poeme"><p>Ô Mado, quand tu ris derrière ton comptoir,<br>le barrage tremble, et moi aussi.<br>Ta friture est mon festin du soir.<br>Je garde l’eau, tu gardes ma vie.</p><p class="sig">B. S.<br><small>(ne jamais envoyer)</small></p></div>'},
 /* chapitre 4 */
 barque:{t:'photo',nom:'La barque retrouvée',src:D96+' · photo des gendarmes, 16 août, 6 h 10',img:'barque',alt:'Une barque blanche, « La Libellule », seule sur l’eau dans la brume du matin.'},
 salle:{t:'photo',nom:'La salle de bains de Solène',src:D96+' · photo des gendarmes, 17 août',img:'salle',alt:'Un lavabo blanc photographié au flash, avec un repère jaune numéro 4 posé par les gendarmes.'},
 gare:{t:'cassette',nom:'L’audition du chef de gare',src:D96+' · dictaphone des gendarmes, 17 août',son:'c4_gare',etiq:'Chef de gare · 17/08/96',
  texte:'Le chef de gare : « Le 16 août, au matin, pour le train de 5 h 47, j’ai vendu un billet à une jeune femme. Les cheveux courts, coupés n’importe comment, et encore mouillés. Elle portait un sac de marin. Elle a payé en pièces de dix francs. Est-ce que c’était votre disparue ? Ah non. Sur votre photo, elle a les cheveux longs. »'},
 adieu:{t:'cassette',nom:'Journal de bord, 15 août',src:BID+' · la dernière cassette',son:'c4_journal',etiq:'Journal de bord · 15 août',
  texte:'Solène : « Journal de bord, 15 août, 22 heures. Je n’irai pas au ponton. Mes preuves sont dans le bidon. Je le coule près de l’île. Là, personne n’ira chercher. Mamie Louise a tout préparé. Il faut que tout le monde y croie. Même Yann. Pardon. »'},
 pv:{t:'papier',nom:'Le constat des gendarmes',src:D96,
  html:pv('96/0409','16 août 1996, 6 h 10','<p>Barque « La Libellule » retrouvée à la dérive près de l’île.</p><p>Coque sèche. Rames rentrées. Ciré jaune plié en quatre sur le banc. Amarre lovée, comme au port. Aucune trace de lutte.</p><p>Observation : « C’est drôlement bien rangé, pour un accident. »</p>','CLASSÉ · 1998<br>noyade probable')},
 livret:{t:'papier',nom:'Son livret d’épargne',src:D96+' · relevé demandé à la banque',
  html:'<div class="p-livret"><h4>CAISSE D’ÉPARGNE DE BRUMEVAL</h4><p class="sous">Livret A n° 04 117 · Mlle AUBRY Solène</p><table><tr><th>Date</th><th>Opération</th><th>Solde</th></tr><tr><td>02/07/96</td><td>Versement 800,00</td><td>3 412,50</td></tr><tr><td>01/08/96</td><td>Versement 800,00</td><td>4 212,50</td></tr><tr class="fort"><td>14/08/96</td><td>RETRAIT ESPÈCES 4 200,00</td><td>12,50</td></tr></table></div>'},
 editeur:{t:'papier',nom:'Une lettre de Paris',src:D96+' · trouvée à la mairie',
  html:'<div class="p-lettre"><h4>Éditions Cœur Tendre</h4><p class="sous">Paris, le 2 août 1996</p><p>Chère Barbara de Brumeval,</p><p>Votre roman « Passion sur la digue » nous a bouleversés. Nous le publierons en septembre.</p><p>Soyez tranquille, monsieur le maire : personne ne saura jamais qui se cache derrière Barbara.</p></div>'}};

/* les pièces qui changent avec la vérité tirée au sort */
for(let x=0;x<4;x++){
 PIECES['futs'+x]={t:'photo',nom:'La barque sans lumière',src:BID+' · photo prise par Solène',img:'futs-'+x,alt:'Photo au flash, de nuit : le fond d’une barque, avec des récipients posés près d’une bâche.'};
 PIECES['journal'+x]={t:'cassette',nom:'Journal de bord, 3 août',src:BID+' · une cassette de son baladeur',son:'c2_journal'+x,etiq:'Journal de bord · 3 août',
  texte:`Solène : « Journal de bord, 3 août. Cette nuit, je suis sortie en barque. Près de l’île, il y avait une autre barque, tous feux éteints. Quelqu’un a fait basculer ${CONT[x]} par-dessus bord. Ce matin, au même endroit, ${EAU[x]} J’ai pris une photo, et j’ai rempli une fiole. Je veux savoir. »`};
 PIECES['labo'+x]={t:'papier',nom:'La lettre de Karine',src:BID,
  html:`<div class="p-labo"><p class="date">Lyon, le 9 août 1996</p><p>Ma Solène,</p><p>J’ai passé ta fiole au labo de la fac, en douce. Verdict : ${LABO[x]}.</p><p>Ça ne tombe pas du ciel dans un lac ! Qui fait ça ? Sois prudente.</p><p class="sig">Je t’embrasse, Karine</p></div>`}}
for(const v of['ok','ko']){const ok=v==='ok';
 PIECES['cahier_'+v]={t:'papier',nom:'Le cahier du hangar',src:D96+' · saisi chez Yann Le Goff',
  html:'<div class="p-cahier"><h4>Retours du 15 août, le soir</h4><table>'+ligne('22 h 40','Pédalo 4','visa Y.L.G.')+ligne('23 h 15','Barque 7','visa Y.L.G.')+(ok?ligne('23 h 35','Pédalo 2','visa Y.L.G.')+ligne('23 h 55','Pédalo 6','visa Y.L.G.'):ligne('23 h 35','Pédalo 2','<i>Personne au hangar ! Je le laisse sur la plage. Un client</i>')+ligne('23 h 55','Pédalo 6','<i>Toujours personne. Clé sous le paillasson.</i>'))+'</table></div>'};
 PIECES['caisse_'+v]={t:'papier',nom:'La bande de la caisse',src:D96+' · saisie à la guinguette',
  html:'<div class="p-ticket"><h4>CHEZ MADO</h4><p class="sous">GUINGUETTE DU LAC · 15/08/96<br>CAISSIÈRE : MADO</p>'+(ok?ticketL('23:21','2 PASTIS','24,00')+ticketL('23:29','4 LIMONADE','32,00')+ticketL('23:36','1 FRITURE','45,00')+ticketL('23:44','3 BIÈRE','36,00')+ticketL('23:58','2 CAFÉ','12,00'):ticketL('23:14','2 PASTIS','24,00')+ticketL('23:21','4 LIMONADE','32,00')+'<p class="pause">*** 23:24 CAISSE FERMÉE ***</p><p class="pause">*** 00:07 CAISSE OUVERTE ***</p>'+ticketL('00:09','3 BIÈRE','36,00'))+'<p class="sous">MERCI ET À BIENTÔT</p></div>'};
 PIECES['direct_'+v]={t:'cassette',nom:'Radio Brumeval, le feu d’artifice',src:D96+' · archives de la radio',son:'c3_radio_'+v,etiq:'Radio Brumeval · direct',
  texte:ok?'L’animatrice : « En direct de la digue, pour Radio Brumeval ! Il est 23 h 30 pile, et c’est monsieur le maire en personne qui allume la première fusée. Bravo, monsieur Lantier ! Oh ! La belle bleue ! »':'L’animatrice : « En direct de la digue, pour Radio Brumeval ! Il est 23 h 30. On attendait monsieur le maire pour donner le signal, mais monsieur Lantier reste introuvable. Tant pis ! C’est le chef artificier qui allume la première fusée. Oh ! La belle bleue ! »'};
 PIECES['ronde_'+v]={t:'papier',nom:'La carte de ronde du barrage',src:D96+' · sortie de la pointeuse',
  html:'<div class="p-ronde"><h4>BARRAGE DE BRUMEVAL</h4><p class="sous">Carte de ronde · agent SAUVAGE B.<br>Nuit du 15 au 16 août 1996</p><ul>'+[['22 h 00','22:01'],['22 h 30','22:30'],['23 h 00','23:02'],['23 h 30','23:31'],['0 h 00','00:00'],['0 h 30','00:31']].map((h,i)=>ronde(h,ok||i<3||i>4)).join('')+'</ul></div>'}}

const FAMILLE={photo:'une photo',papier:'un papier',cassette:'une cassette'};
const melange=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a},hasard=a=>a[Math.random()*a.length|0];

/* La donne d'un chapitre : qui reçoit quoi. Les pièces indispensables d'abord, une par joueur ; les pièces d'ambiance s'ajoutent
   quand on est assez nombreux ; au-delà, les joueurs en plus reçoivent un double d'une pièce indispensable. À peu de joueurs, chacun en a plusieurs. */
function donneChapitre(c,x,ids){const[ess,ext]=CHAPITRES[c].pieces(x),N=Math.max(1,ids.length),L=melange(ess),D={};for(const id of ids)D[id]=[];
  for(const[p,seuil]of ext)if(N>=seuil)L.push(p);
  if(!ids.length)return D;
  if(N>=L.length){const J=melange(ids);L.forEach((p,i)=>D[J[i]].push(p));const E=melange(ess);for(let i=L.length;i<N;i++)D[J[i]].push(E[(i-L.length)%E.length])}
  else{const J=melange(ids);L.forEach((p,i)=>D[J[i%N]].push(p))}
  return D}
if(typeof module!=='undefined')module.exports={INTRO,recitNuit,SUSPECTS,CHAPITRES,PIECES,GAGES,GRADES,APPEL,APPEL_T,FAMILLE,LIEUX,donneChapitre,melange,hasard};
