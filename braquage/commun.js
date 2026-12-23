/* Le grand braquage : ce que l'écran au sol et les téléphones ont en commun.
   Sept talents, leurs pictogrammes (tracés maison dans un carré de 100 × 100) et les réglages de chacune des quatre portes. */
const TALENTS={
  guet:{nom:'L’Œil',metier:'Guet',ico:'M6 50Q50 10 94 50Q50 90 6 50ZM50 33a17 17 0 1 0 .1 0M50 45a5 5 0 1 0 .1 0',
    quoi:'Toi seul vois la caméra de surveillance.',
    comment:['Sur ton écran, le faisceau rouge tourne autour de la porte.','Quand il arrive sur quelqu’un, crie-lui de tout lâcher : toucher à son verrou sous le faisceau, c’est se faire repérer.','Ton brouilleur aveugle la caméra quelques secondes. Garde-le pour le grand moment.'],
    tic:'Main en visière, en permanence.'},
  croc:{nom:'Doigts de fée',metier:'Crochetage',ico:'M24 46H76V92H24ZM34 46V30a16 16 0 0 1 32 0V46M50 62a5 5 0 1 0 .1 0M50 70V80',
    quoi:'Tu crochètes la serrure.',
    comment:['Les goupilles montent et descendent.','Touche l’écran pile quand la goupille allumée passe dans le trait doré.','Trois ratés de suite, et le crochet casse.'],
    tic:'Tire la langue pour te concentrer.'},
  hack:{nom:'Le Pirate',metier:'Piratage',ico:'M8 16H92V84H8ZM22 38L38 50L22 62M48 64H70',
    quoi:'Tu pirates le verrou électronique.',
    comment:['Le code change à chaque porte.','Ses chiffres sont éparpillés sur les téléphones des autres : demande-les à voix haute.','Un mauvais code fait perdre du temps.'],
    tic:'Dis « je suis dedans » à chaque code réussi.'},
  acro:{nom:'L’Anguille',metier:'Acrobatie',ico:'M50 3V26M50 26a9 9 0 1 0 .1 0M50 44V68M50 50L27 38M50 50L73 38M50 68L35 94M50 68L65 94',
    quoi:'Tu descends au bout d’une corde, entre les lasers.',
    comment:['Tiens ton téléphone bien à plat, comme un plateau, un pouce posé sur l’image.','Penche-le tout doucement pour garder la bille dans le cercle vert.','Une fois en place, ne tremble plus.'],
    tic:'Sur une jambe, c’est plus classe.'},
  bras:{nom:'Gros Bras',metier:'Force',ico:'M8 38V62M21 27V73M21 50H79M79 27V73M92 38V62',
    quoi:'Tu pompes le vérin qui force la porte.',
    comment:['Secoue ton téléphone pour faire monter la pression.','Garde l’aiguille dans le vert : trop bas, tout retombe ; dans le rouge, la soupape lâche.'],
    tic:'Pousse des cris d’haltérophile.'},
  perc:{nom:'La Perceuse',metier:'Perçage',ico:'M8 30H58V58H8ZM58 38H74V50H58ZM74 44H96M20 58V88H40V58',
    quoi:'Tu perces le blindage.',
    comment:['Garde le doigt appuyé pour percer.','Relâche avant la surchauffe, laisse refroidir, puis repars.','Un foret fondu, c’est du temps perdu.'],
    tic:'Fais le bruit de la perceuse avec la bouche.'},
  orei:{nom:'L’Oreille',metier:'Écoute',ico:'M50 14a36 36 0 1 0 .1 0M50 32a18 18 0 1 0 .1 0M50 4V14M50 50L63 37M86 50H96M4 50H14M50 86V96',
    quoi:'Tu trouves la combinaison à l’oreille.',
    comment:['Fais tourner la molette du bout du doigt.','Plus le signal grandit, plus tu approches : arrête-toi sur le déclic.','Les autres ont des indices sur tes numéros : demande-leur.'],
    tic:'Dis « chut ! » très fort, très souvent.'}};
const METIERS=['croc','hack','acro','bras','perc','orei'];
const PORTES=[['LA TRAPPE DE SERVICE','Trappe'],['LE SAS BLINDÉ','Sas'],['LE DIAPHRAGME','Diaphragme'],['LA PORTE DU COFFRE','Coffre']];
/* réglages de la porte d (0 à 3) ; f allonge (facile) ou raccourcit (difficile) ce qui presse ; n = nombre de verrous à préparer
   (plus on est nombreux, plus un verrou prêt le reste longtemps) */
function REGLAGE(d,f=1,n=4){d=Math.max(0,Math.min(3,d|0));const k=a=>a[d];
  return{d,tenir:k([5,4.5,4,3.5])*Math.sqrt(f),accord:1,expire:d?Math.round(k([0,70,52,40])*f*(1+.1*Math.max(0,n-4))):0,
    cam:{vit:k([20,26,32,38])/Math.sqrt(f),demi:15,volte:k([0,.25,.35,.45])},batterie:k([7,6,5.5,5])*Math.sqrt(f),recharge:9,
    croc:{n:k([3,4,4,5]),vit:k([1,1.1,1.2,1.3]),tol:k([.2,.18,.165,.15])},
    hack:{n:k([3,4,5,6])},
    acro:{r:k([.36,.32,.28,.25]),vit:k([0,.1,.17,.24]),dur:k([3.5,4,4.5,5])},
    bras:{bas:k([50,55,58,60]),haut:k([82,80,78,77]),fuite:k([9,10,11,12]),dur:k([2,2.5,3,3])},
    perc:{dur:k([5,6,7,8]),chauffe:k([26,30,34,38]),durs:k([0,1,2,2])},
    orei:{n:k([2,3,3,4]),tol:k([2.4,2,1.7,1.5])}}}
const svgTalent=(k,cl='')=>'<svg class="'+cl+'" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="'+TALENTS[k].ico+'"/></svg>';
/* couleur d'encre lisible sur une couleur de joueur */
const encre=h=>{const n=parseInt(h.slice(1),16),l=(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255;return l>.55?'#14161a':'#ffffff'};
const euros=v=>{v=Math.round(v);return v>=1e6?(v/1e6).toFixed(v%1e6===0?0:v%1e5===0?1:2).replace('.',',')+' M€':String(v).replace(/\B(?=(\d{3})+$)/g,'\u202f')+' €'};
