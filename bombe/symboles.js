/* Les symboles gravés sur la bombe et imprimés dans le mode d'emploi : tracés maison, dans un carré de 100 × 100.
   Ils n'ont volontairement pas de nom : aux joueurs de les décrire (« une sorte d'œil avec des cils »). */
const GLYPHES=[
  'M50 94V12M20 14v18q0 24 30 24t30-24V14M34 78h32',
  'M50 52a6 6 0 0 1 12 0a14 14 0 0 1-28 0a22 22 0 0 1 44 0a32 32 0 0 1-62 8M18 90h64',
  'M8 58Q50 14 92 58Q50 100 8 58ZM50 45a13 13 0 1 1-.1 0M24 30L14 15M50 22V5M76 30L86 15',
  'M50 6Q74 30 70 66H30Q26 30 50 6ZM30 50L11 78L31 70M70 50L89 78L69 70M41 80l9 15l9-15',
  'M50 94V10M50 64H22V34M50 48H78V20M30 94H70',
  'M12 82V28L32 54L50 16L68 54L88 28V82Z',
  'M50 27V92M50 8a9 9 0 1 1-.1 0M29 42H71M12 58Q18 92 50 92Q82 92 88 58',
  'M58 5L20 56H47L39 96L82 40H53Z',
  'M8 58a17 17 0 1 0 34 0a17 17 0 1 0-34 0M58 58a17 17 0 1 0 34 0a17 17 0 1 0-34 0M42 53Q50 44 58 53M9 50L3 24M91 50L97 24',
  'M8 50Q38 12 70 50Q38 88 8 50ZM70 50L94 26V74ZM28 43v4',
  'M8 54Q10 12 50 12Q90 12 92 54ZM50 54V82Q50 95 38 95Q26 95 26 83M50 12V3',
  'M20 93V44Q20 8 50 8Q80 8 80 44V93L65 78L50 93L35 78ZM38 42v6M62 42v6',
  'M50 7a19 19 0 1 1-.1 0M50 45V94M50 92H76M50 73H69',
  'M8 54Q10 10 50 10Q90 10 92 54ZM38 54Q40 80 30 93H70Q60 80 62 54M32 36v3M56 28v3M72 40v2',
  'M24 91H60Q82 91 82 73T60 55H40Q18 55 18 37T40 19H76M62 6L77 19L62 32',
  'M64 9A42 42 0 1 0 91 66A35 35 0 0 1 64 9ZM80 16v18M71 25h18',
  'M10 50L50 9L90 50M23 42V91H77V42M43 91V65H58V91M70 24V10',
  'M50 8V92M50 30L22 8M50 30L78 8M50 56L14 32M50 56L86 32M32 92Q50 74 68 92'];
/* pour l'écran (canvas) : le symbole n, centré en x, y, de taille t */
function traceGlyphe(c,n,x,y,t,col,gros=9){c.save();c.translate(x-t/2,y-t/2);c.scale(t/100,t/100);c.lineWidth=gros;c.lineCap=c.lineJoin='round';c.strokeStyle=col;c.stroke(new Path2D(GLYPHES[n]));c.restore()}
/* pour les téléphones : le même en SVG */
const svgGlyphe=n=>'<svg class="gl" viewBox="-6 -6 112 112" aria-hidden="true"><path d="'+GLYPHES[n]+'"/></svg>';
/* les couleurs de la bombe, communes à l'écran et aux téléphones */
const TEINTES={rouge:'#e2332a',bleu:'#2470ea',jaune:'#ffc61a',vert:'#22a94a',blanc:'#f4f2ec',noir:'#17171b'};
