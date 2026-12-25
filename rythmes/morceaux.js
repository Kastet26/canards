/* La boîte à rythmes : ce que l'écran et les téléphones partagent. Les sons à enregistrer (les « kits »), les styles de musique,
   et la partition : la liste de tout ce qui se joue, pas par pas, calculée de la même façon des deux côtés. Le téléphone sait ainsi
   quand son propre son passe, sans que l'écran ait à le lui dire.

   Pour ajouter un kit : douze sons, un par rôle, dans l'ordre de ROLES ([mot à l'écran, conseil au joueur]) et quelques slogans.
   Pour ajouter un style : voir STYLES. Un motif de batterie est une suite de seize signes par mesure (x : coup, X : coup appuyé,
   o : coup léger, . : rien) ; deux mesures à la suite font un motif de deux mesures. Une ligne chantée est une liste de notes
   [pas, degré, longueur en pas], le degré comptant dans l'accord du moment : 0 la fondamentale, 1 la tierce, 2 la quinte, 3 l'octave. */

/* les douze pistes, de la plus utile à la moins utile : à peu de joueurs, seules les premières existent */
const ROLES=['poum','clac','tss','basse','voix','phrase','cri','toc','tchi','pop','choeur','brr'];
/* nom : l'instrument ; prise : durée de l'enregistrement (s) ; garde : ce qu'on en conserve au plus (s) ; note : le son est rejoué à plusieurs hauteurs */
const ROLE={
  poum:{nom:'La grosse caisse',prise:1.3,garde:.42},
  clac:{nom:'La caisse claire',prise:1.3,garde:.42},
  tss:{nom:'Le charleston',prise:1.3,garde:.16},
  basse:{nom:'La basse',prise:1.9,garde:1.1,note:1},
  voix:{nom:'La voix',prise:1.9,garde:1.1,note:1},
  phrase:{nom:'Le slogan',prise:2.9,garde:2.4},
  cri:{nom:'Le cri',prise:1.6,garde:.85},
  toc:{nom:'La percussion',prise:1.3,garde:.28},
  tchi:{nom:'La cymbale',prise:1.5,garde:.55},
  pop:{nom:'La petite percu',prise:1.3,garde:.28},
  choeur:{nom:'Le chœur',prise:1.9,garde:1.3,note:1},
  brr:{nom:'Le roulement',prise:1.9,garde:1.1}};

const KITS=[
  {nom:'Beatbox',sons:{
    poum:['POUM','Grave et sec, les lèvres serrées.'],
    clac:['TCHAK','Sec comme une claque : « tchak ! »'],
    tss:['TSS','Tout petit, entre les dents.'],
    basse:['DOUM','Une note grave, tenue une seconde : « dooouum ».'],
    voix:['LAAA','Chante une note et tiens-la une seconde.'],
    phrase:['','Dis-le fort, comme un animateur de fête foraine.'],
    cri:['HEY !','Un cri court et joyeux.'],
    toc:['TOC','Un claquement de langue.'],
    tchi:['TCHIII','Long, comme une cymbale qui résonne.'],
    pop:['POP','Un bruit de bouchon, avec les lèvres.'],
    choeur:['OUUUH','Chante « ouh » et tiens la note.'],
    brr:['BRRR','Fais vibrer tes lèvres, comme un cheval.']},
   slogans:['C’est parti !','Tout le monde danse !','Plus fort la musique !','Levez les bras !','On lâche rien !']},
  {nom:'La ferme',sons:{
    poum:['MEUH','La vache : court et très grave.'],
    clac:['COT !','La poule : sec et pointu.'],
    tss:['CUI','Le poussin : tout petit.'],
    basse:['GROIN','Le cochon : grave, tenu une seconde.'],
    voix:['MIAOUUU','Le chat : chante-le et tiens la note.'],
    phrase:['','Dis-le comme un coq très fier de lui.'],
    cri:['OUAF !','Le chien : un seul aboiement.'],
    toc:['COIN','Le canard : nasillard et court.'],
    tchi:['BÊÊÊ','Le mouton : long et chevrotant.'],
    pop:['PIOU','L’oisillon : aigu et court.'],
    choeur:['HOU HOUUU','La chouette : chante et tiens la fin.'],
    brr:['HIIII','Le cheval qui hennit, en secouant la tête.']},
   slogans:['Cocorico !','À la ferme, on danse !','Tous à l’étable !','Qui a lâché les poules ?']},
  {nom:'La cuisine',sons:{
    poum:['BLOUP','La soupe qui fait une grosse bulle.'],
    clac:['TCHAC','Le couteau sur la planche.'],
    tss:['PSCHT','La cocotte qui siffle, tout petit.'],
    basse:['MIAAAM','Grave et gourmand, tenu une seconde.'],
    voix:['MMMMH','Chante-le, bouche fermée : c’est trop bon.'],
    phrase:['','Dis-le comme un grand chef en colère.'],
    cri:['AÏE !','Tu viens de te brûler.'],
    toc:['TOC','La cuillère en bois sur la casserole.'],
    tchi:['FRRRR','La friture dans la poêle, bien longue.'],
    pop:['POP','Le bouchon qui saute.'],
    choeur:['SLUUURP','Aspire tes nouilles et tiens la note.'],
    brr:['GLOUGLOU','La bouteille qui se vide.']},
   slogans:['À table !','Ça va refroidir !','Chaud devant !','Qui a fini le dessert ?']},
  {nom:'Les monstres',sons:{
    poum:['BOUH','Grave et court, pour faire peur.'],
    clac:['CRAC','Un os qui craque.'],
    tss:['HSSS','Le serpent, tout petit.'],
    basse:['GRRRR','Le grognement de l’ogre, tenu une seconde.'],
    voix:['OUUUH','Le fantôme : chante et tiens la note.'],
    phrase:['','Dis-le avec la voix du grand méchant.'],
    cri:['AAAH !','Le cri de celui qui a vu le monstre.'],
    toc:['CLAC','Les dents du squelette.'],
    tchi:['CHHHH','Le souffle du dragon, bien long.'],
    pop:['GLOUPS','Tu avales ta salive de peur.'],
    choeur:['AOUUUH','Le loup-garou : hurle à la lune et tiens.'],
    brr:['RRRRR','Le ronflement de la bête.']},
   slogans:['Mouahahaha !','Je vais vous manger !','Bienvenue au château !','Qui a peur du noir ?']},
  {nom:'Les robots',sons:{
    poum:['BOUM','Le pas du robot géant.'],
    clac:['BZZT','Un court-circuit.'],
    tss:['TIC','Un relais minuscule.'],
    basse:['BOOOP','Une note grave de robot, tenue une seconde.'],
    voix:['BIIIP','Une note aiguë de robot, tenue une seconde.'],
    phrase:['','Dis-le sans aucune émotion, mot par mot.'],
    cri:['ERREUR !','L’alarme du robot.'],
    toc:['CLIC','Un bouton qu’on enfonce.'],
    tchi:['PSHHHH','Un vérin qui se dégonfle.'],
    pop:['BIP','Tout petit et tout rond.'],
    choeur:['OUIIIN','Une sirène : chante et tiens la note.'],
    brr:['TRRRR','Le moteur qui démarre.']},
   slogans:['Je suis un robot.','Batterie faible.','Danse obligatoire.','Mise à jour terminée.']},
  {nom:'La jungle',sons:{
    poum:['OUGA','Le gorille : court et très grave.'],
    clac:['KAK !','Le perroquet : sec.'],
    tss:['TSSS','Le serpent, tout petit.'],
    basse:['ROOOAR','Le lion : grave, tenu une seconde.'],
    voix:['OUH OUH AAAH','Le singe : chante la fin et tiens-la.'],
    phrase:['','Dis-le comme un explorateur perdu.'],
    cri:['YAAAH !','Le cri de la liane.'],
    toc:['TOC','La noix de coco.'],
    tchi:['KSSSS','La pluie sur les feuilles, bien longue.'],
    pop:['PLOC','Une goutte dans la mare.'],
    choeur:['HOUUU','Le vent dans les arbres : chante et tiens.'],
    brr:['PRRRT','L’éléphant qui barrit.']},
   slogans:['Bienvenue dans la jungle !','Attention aux crocodiles !','Qui a volé mes bananes ?','Tous sur la liane !']}];

/* acc : les quatre accords, un par mesure ([fondamentale en numéro MIDI, 'm' mineur ou 'M' majeur]) ; sw : balancement des doubles
   croches (0,5 : droit) ; A : les motifs du début, B : ceux du « drop », plus fournis ; piano : les accords plaqués de la machine. */
const STYLES=[
  {nom:'House',bpm:122,sw:.5,acc:[[45,'m'],[41,'M'],[48,'M'],[43,'M']],
   danse:['Les bras en l’air, on rebondit !','On saute sur chaque « poum » !'],
   A:{poum:'x...x...x...x...',clac:'....x.......x...',tss:'..x...x...x...x.',tchi:'......x.......x.',toc:'...x..x....x..x.',pop:'.......x.....x.x',
      basse:[[2,0,2],[6,0,2],[10,0,2],[14,2,2]],voix:[[[0,2,3],[3,2,3],[6,1,2]],[[0,2,3],[3,3,3],[6,2,2],[12,1,2]]],choeur:[[[0,2,12]],[]],piano:'x..x..x...x.x...'},
   B:{poum:'x...x...x...x...',clac:'....x.......x..o',tss:'o.X.o.X.o.X.o.X.',tchi:'..x...x...x...x.',toc:'.x.x..x..x.x..x.',pop:'..x..x.x..x..x.x',
      basse:[[2,0,2],[6,0,2],[8,0,1],[10,0,2],[14,3,2]],voix:[[0,1,2],[3,1,1],[4,2,2],[7,1,1],[8,3,3],[11,2,1],[12,1,2]],choeur:[[0,3,6],[8,2,6]],piano:'x..x..x..x..x.x.'}},
  {nom:'Hip-hop',bpm:90,sw:.57,acc:[[36,'m'],[44,'M'],[41,'m'],[43,'M']],
   danse:['Hochez la tête, les bras croisés.','Les mains en l’air, de gauche à droite !'],
   A:{poum:'x.....x...x.....x......x..x..x..',clac:'....x.......x...',tss:'x.x.x.xxx.x.x.x.',tchi:'..............x.',toc:'..x.....x..x....',pop:'.......x........',
      basse:[[[0,0,3],[6,0,2],[10,0,3]],[[0,0,3],[7,0,1],[10,2,2],[13,0,2]]],voix:[[4,1,2],[7,2,3],[12,1,3]],choeur:[[[0,3,10]],[]],piano:'x......x........'},
   B:{poum:'x..x..x...x....x',clac:'....x..o....x.o.',tss:'x.x.x.x.x.xxx.x.',tchi:'......x.......x.',toc:'..x..x....x..x..',pop:'...x......x....x',
      basse:[[0,0,2],[3,0,1],[6,0,2],[10,2,2],[13,0,1],[14,3,2]],voix:[[0,2,2],[3,1,2],[6,0,2],[10,1,2],[13,2,2]],choeur:[[0,3,8],[8,2,6]],piano:'x..x...x..x.....'}},
  {nom:'Reggaeton',bpm:96,sw:.5,acc:[[38,'m'],[46,'M'],[41,'M'],[36,'M']],
   danse:['On roule des hanches, tranquille.','Les genoux pliés, on descend, on remonte !'],
   A:{poum:'x...x...x...x...',clac:'...x..x....x..x.',tss:'x.x.x.x.x.x.x.x.',tchi:'......x.......x.',toc:'...x......x.....',pop:'.....x.......x..',
      basse:[[0,0,3],[3,0,3],[6,2,2],[8,0,3],[11,0,3],[14,2,2]],voix:[[0,2,2],[3,2,1],[4,1,2],[8,2,2],[11,1,1],[12,0,2]],choeur:[[[0,2,10]],[]],piano:'...x..x....x..x.'},
   B:{poum:'x...x...x...x...',clac:'...X..x....X..x.',tss:'x.xxx.x.x.xxx.x.',tchi:'..x...x...x...x.',toc:'x..x..x.x..x..x.',pop:'.x...x...x...x..',
      basse:[[0,0,3],[3,0,1],[4,0,2],[6,2,2],[8,0,3],[11,0,1],[12,0,2],[14,3,2]],voix:[[0,2,1],[1,2,1],[3,1,2],[6,2,2],[8,3,2],[11,2,1],[12,1,2],[14,0,2]],choeur:[[0,3,6],[8,2,6]],piano:'x..x..x.x..x..x.'}},
  {nom:'Funk',bpm:106,sw:.54,acc:[[40,'m'],[40,'m'],[45,'M'],[47,'M']],
   danse:['Un doigt vers le ciel, un doigt vers le sol !','On tourne sur soi-même, les épaules d’abord !'],
   A:{poum:'x.....x...x.....x..x..x...x.x...',clac:'....x..o.o..x..o',tss:'XoxoXoxoXoxoXoxo',tchi:'..............x.',toc:'..x..x....x..x..',pop:'...x.....x......',
      basse:[[0,0,2],[3,3,1],[6,0,1],[7,0,1],[10,3,1],[12,0,2],[15,2,1]],voix:[[2,2,1],[3,2,1],[6,1,2],[10,2,1],[11,2,1],[14,3,2]],choeur:[[[0,2,6]],[[8,3,6]]],piano:'..x..x....x.x...'},
   B:{poum:'x..x....x.x..x..',clac:'....x..o.o..x.oo',tss:'XoxoXoxoXoxoXoxo',tchi:'......x.......x.',toc:'.x..x..x.x..x...',pop:'x..x..x...x..x..',
      basse:[[0,0,1],[2,0,1],[3,3,1],[6,0,1],[7,2,1],[8,0,2],[11,3,1],[12,0,1],[14,2,1],[15,3,1]],voix:[[0,2,1],[2,2,1],[3,3,2],[6,1,1],[8,2,1],[10,2,1],[11,3,2],[14,1,2]],choeur:[[0,3,4],[8,2,4]],piano:'..x..x.x..x.x..x'}},
  {nom:'Rock de stade',bpm:84,sw:.5,acc:[[40,'M'],[43,'M'],[45,'M'],[45,'M']],
   danse:['Tapez des pieds : POUM POUM. Des mains : CLAC !','Le poing en l’air, tout le monde chante !'],
   A:{poum:'x.x.....x.x.....',clac:'....x.......x...',tss:'x...x...x...x...',tchi:'....x.......x...',toc:'..............x.',pop:'......x.......x.',
      basse:[[0,0,2],[2,0,2],[8,0,2],[10,0,2],[12,2,2],[14,2,2]],voix:[[4,2,4],[12,1,4]],choeur:[[4,3,4],[12,2,4]],piano:'x.x.....x.x.....'},
   B:{poum:'x.x.....x.x...x.',clac:'....X.......X.xx',tss:'x.x.x.x.x.x.x.x.',tchi:'....x.......x...',toc:'..x...x...x...x.',pop:'......x..x....x.',
      basse:[[0,0,2],[2,0,2],[4,0,2],[6,0,2],[8,0,2],[10,0,2],[12,2,2],[14,3,2]],voix:[[0,2,4],[4,3,4],[8,2,4],[12,1,4]],choeur:[[0,3,8],[8,2,8]],piano:'x.x.x.x.x.x.x.x.'}},
  {nom:'Disco',bpm:116,sw:.5,acc:[[45,'m'],[38,'M'],[43,'M'],[36,'M']],
   danse:['Le doigt en haut à droite, en bas à gauche !','On tourne et on tape dans les mains !'],
   A:{poum:'x...x...x...x...',clac:'....x.......x...',tss:'x.xxx.xxx.xxx.xx',tchi:'..x...x...x...x.',toc:'...x..x....x..x.',pop:'.......x.......x',
      basse:[[0,0,2],[2,3,2],[4,0,2],[6,3,2],[8,0,2],[10,3,2],[12,0,2],[14,3,2]],voix:[[[0,2,3],[4,1,3],[8,2,2],[11,3,3]],[[0,3,3],[4,2,3],[8,1,2],[11,2,3]]],choeur:[[[0,2,14]],[[0,3,14]]],piano:'..x...x...x...x.'},
   B:{poum:'x...x...x...x...',clac:'....x.......x.o.',tss:'x.xxx.xxx.xxx.xx',tchi:'..x...x...x...x.',toc:'.x.x..x..x.x..x.',pop:'x..x..x.x..x..x.',
      basse:[[0,0,2],[2,3,1],[3,3,1],[4,0,2],[6,3,2],[8,0,2],[10,3,1],[11,2,1],[12,0,2],[14,3,2]],voix:[[0,2,2],[2,3,2],[4,2,2],[7,1,1],[8,2,2],[10,3,2],[12,1,3]],choeur:[[0,3,6],[8,2,6]],piano:'..x..x.x..x..x.x'}}];

/* combien de sons par joueur selon le nombre de micros, pour que le morceau ait toujours au moins cinq pistes */
const sonsParJoueur=n=>n<=1?5:n===2?3:n<=5?2:1;
const nbPistes=n=>Math.min(12,Math.max(1,n)*sonsParJoueur(n));
/* le mot à l'écran pour un rôle : le slogan du morceau pour « phrase » */
const motDe=(kit,role,sl)=>role==='phrase'?'« '+KITS[kit].slogans[(sl|0)%KITS[kit].slogans.length]+' »':KITS[kit].sons[role][0];

/* ---------- la partition ----------
   style : numéro dans STYLES ; nb : nombre de pistes (les nb premiers rôles) ; opt : {long: morceau allongé, boeuf: avec la partie libre}.
   Rend {pas: durée d'un pas (s), t(s): instant du pas s, sections:[{c, nom, m: première mesure, n: mesures, cues:[[mesure, texte]]}],
   entrees:[[piste, pas]] (le montage), ev:[…] trié par pas, mesures, duree}.
   Un événement : {i: piste, s: pas, v: force, n: note MIDI, l: longueur en pas} pour un son de joueur ;
   {y: 'nappe'|'piano'|'montee'|'impact', s, l, v, notes} pour la machine. */
const ORDRE=['poum','tss','clac','basse','toc','tchi','pop','voix','choeur','cri','phrase','brr'],BOUCLES=['poum','clac','tss','tchi','toc','pop','basse','voix','choeur'];
const FORCE={x:.85,X:1,o:.42};
function partition(style,nb,opt){
  const st=STYLES[style%STYLES.length],pas=60/st.bpm/4,R=ROLES.slice(0,nb),ev=[],sections=[],lent=st.bpm<100,long=opt&&opt.long?2:1,
    t=s=>s*pas+((s&1)?(st.sw-.5)*2*pas:0),a=r=>R.includes(r),i=r=>R.indexOf(r);
  const tierce=q=>q==='m'?3:4,degre=(ac,d)=>[0,tierce(ac[1]),7,12][d]||0;
  /* une mesure d'un rôle : m mesure absolue, b mesure dans la section, de…a pas joués, k force */
  function mesure(role,G,m,b,k=1,de=0,jusque=16){if(!a(role))return;const P=G[role];if(!P)return;const ac=st.acc[b%4];
    if(typeof P==='string'){const n=P.length>>4,q=P.slice((b%n)*16,(b%n)*16+16);for(let s=de;s<jusque;s++)if(q[s]!=='.')ev.push({i:i(role),s:m*16+s,v:FORCE[q[s]]*k})}
    else{const L=Array.isArray(P[0]&&P[0][0])||P[0]&&P[0].length===0||(P.length&&Array.isArray(P[0])&&P[0].length&&Array.isArray(P[0][0]))?P[b%P.length]:P;
      for(const[s,d,l]of L)if(s>=de&&s<jusque)ev.push({i:i(role),s:m*16+s,v:k,n:ac[0]+(role==='basse'?0:24)+degre(ac,d),l:Math.min(l,jusque-s)})}}
  const accord=(b,haut=24)=>{const ac=st.acc[b%4];return[ac[0]+haut,ac[0]+haut+tierce(ac[1]),ac[0]+haut+7]};
  const nappe=(m,b,v=1,l=16)=>ev.push({y:'nappe',s:m*16,l,v,notes:accord(b,12).concat(st.acc[b%4][0]+24)});
  const piano=(G,m,b,v=1)=>{const q=G.piano||'';for(let s=0;s<16;s++)if(q[s]&&q[s]!=='.')ev.push({y:'piano',s:m*16+s,v:FORCE[q[s]]*v,notes:accord(b,24)})};
  const un=(role,s,o)=>{if(a(role))ev.push({i:i(role),s,v:1,...o})};
  /* le roulement qui annonce un changement : le « brr » redit quatre fois, la caisse claire qui se serre */
  const releve=m=>{for(const s of[8,10,12,14])un('brr',m*16+s,{l:2,v:.9});for(const s of[13,15])un('clac',m*16+s,{v:.7})};
  let M=0;const section=(c,nom,n,cues)=>{const o={c,nom,m:M,n,cues};sections.push(o);M+=n;return o};
  const d=st.danse;

  /* 1. le montage : les sons entrent l'un après l'autre */
  {const ordre=ORDRE.filter(a),par=nb<=6?1:2;let n=Math.max(4,Math.ceil(ordre.length/par));n+=n%2;const S=section('montage','Le montage',n,[[0,'Écoutez : vos sons entrent un par un…'],[n-1,'Ça monte !']]),entrees=[];
    ordre.forEach((r,e)=>entrees.push([i(r),(S.m+Math.floor(e/par))*16+(e%par)*8,r]));
    for(let b=0;b<n;b++){const m=S.m+b;nappe(m,b,.55);
      for(const[k,s,r]of entrees){const mb=s>>4;if(BOUCLES.includes(r)){if(m>mb)mesure(r,st.A,m,b);else if(m===mb)mesure(r,st.A,m,b,1,s&15)}
        else if(m===mb)un(r,s,r==='phrase'?{l:16}:r==='brr'?{l:8}:{})}}
    ev.push({y:'montee',s:(S.m+n-1)*16,l:16,v:.7});releve(S.m+n-1);S.entrees=entrees.map(e=>e.slice(0,2))}
  /* 2. le groove */
  {const n=(lent?4:8)*long,S=section('groove','Le groove',n,[[0,'C’est votre morceau. On danse !'],[2,d[0]]]);ev.push({y:'impact',s:S.m*16,v:.7});
    for(let b=0;b<n;b++){const m=S.m+b;nappe(m,b);piano(st.A,m,b);for(const r of BOUCLES)mesure(r,st.A,m,b);if(b%4===0)un('cri',m*16);if(b%4===3)un('cri',m*16+12)}
    releve(S.m+n-1)}
  /* 3. le break : la batterie se tait, on se baisse, le slogan tombe dans le silence */
  {const S=section('break','Le break',4,[[0,'Les bras en l’air… tout doucement…'],[2,'On se baisse… attendez le signal…']]);
    for(let b=0;b<4;b++){const m=S.m+b;nappe(m,b,.8,b===3?4:16);for(const r of['voix','choeur'])if(b<3)mesure(r,st.A,m,b);for(const r of['toc','pop','tchi'])if(b<3)mesure(r,st.A,m,b,.6);
      if(b===2){for(const s of[0,4,8,12])un('clac',m*16+s,{v:.8});for(let s=0;s<16;s+=2)un('tss',m*16+s,{v:.6})}
      if(b===3){for(let s=0;s<4;s++)un('clac',m*16+s,{v:.6+s*.12});un('brr',m*16,{l:4});
        if(a('phrase'))un('phrase',m*16+4,{l:12,v:1.15});else if(a('cri')){un('cri',m*16+8);un('cri',m*16+12)}}}
    ev.push({y:'montee',s:(S.m+2)*16,l:20,v:1})}
  /* 4. le drop */
  {const n=(lent?4:8)*long,S=section('drop','Le drop',n,[[0,'SAUTEZ !'],[2,d[1]]]);ev.push({y:'impact',s:S.m*16,v:1});
    for(let b=0;b<n;b++){const m=S.m+b;nappe(m,b);piano(st.B,m,b);for(const r of BOUCLES)mesure(r,st.B,m,b);if(b%4===0)un('cri',m*16);if(b%4===3)un('cri',m*16+12)}
    releve(S.m+n-1)}
  /* 5. le bœuf : la machine garde le tempo, les téléphones jouent */
  if(!opt||opt.boeuf!==0){const n=lent?4:8,S=section('boeuf','Le bœuf',n,[[0,'À vous ! Tapez sur votre téléphone.']]);S.libre=true;
    for(let b=0;b<n;b++){const m=S.m+b;nappe(m,b,.7);mesure('poum',st.A,m,b);mesure('basse',st.A,m,b);mesure('tss',st.A,m,b,.5)}
    ev.push({y:'montee',s:(S.m+n-1)*16,l:16,v:.8})}
  /* 6. le final, et la dernière note où tout le monde joue en même temps */
  {const S=section('final','Le final',4,[[0,'Tous ensemble, une dernière fois !'],[2,'Préparez votre plus belle pose…']]);ev.push({y:'impact',s:S.m*16,v:1});
    for(let b=0;b<4;b++){const m=S.m+b;nappe(m,b);piano(st.B,m,b);for(const r of BOUCLES)mesure(r,st.B,m,b,1,0,b===3?12:16);un('cri',m*16)}
    const m=S.m+3;for(let s=12;s<16;s++){un('clac',m*16+s,{v:.6+.12*(s-12)});un('poum',m*16+s,{v:.8})}un('brr',m*16+8,{l:8});
    const F=section('fin','Pose !',1,[[0,'POSE ! Plus personne ne bouge !']]),s=F.m*16,ac=st.acc[0];ev.push({y:'impact',s,v:1.1},{y:'nappe',s,l:10,v:1,notes:accord(0,12).concat(ac[0]+24)});
    for(const r of['poum','clac','tchi','toc','pop','cri'])un(r,s);un('basse',s,{n:ac[0],l:8});un('voix',s,{n:ac[0]+24+7,l:8});un('choeur',s,{n:ac[0]+24+12,l:8});un('phrase',s+4,{echo:1})}
  ev.sort((x,y)=>x.s-y.s);
  return{style:st,pas,t,sections,entrees:sections[0].entrees,ev,mesures:M,duree:t(M*16)+1.2}}
/* la section jouée à la mesure m, et le texte à montrer */
function sectionA(P,m){let S=P.sections[0];for(const q of P.sections)if(m>=q.m)S=q;let cue='';for(const[b,txt]of S.cues)if(m-S.m>=b)cue=txt;return{S,cue,b:m-S.m}}

/* ---------- le découpage d'une prise ----------
   x : échantillons de -1 à 1, fe : par seconde. On cherche le son le plus fort, on recule jusqu'au début de son attaque, on s'arrête
   quand il s'éteint (ou après « garde » secondes). Rend {deb, fin, max} en numéros d'échantillons ; max : sa force, de 0 à 1.
   brut : la prise entière, telle que le micro l'a entendue (c'est le cas sur le téléphone). On mesure alors le bruit de la pièce, car
   une fête n'est jamais silencieuse : le son doit en sortir nettement, et on ne recule ni n'avance dans ce bruit. */
function decoupe(x,fe,garde,brut){const n=x.length,env=new Float32Array(n),up=1-Math.exp(-1/(fe*.002)),dn=1-Math.exp(-1/(fe*.035));let e=0,max=0,im=0,p=0,q=0;const a=Math.exp(-2*Math.PI*70/fe);
  for(let k=0;k<n;k++){q=a*(q+x[k]-p);p=x[k];const v=Math.abs(q);e+=(v-e)*(v>e?up:dn);env[k]=e;if(e>max){max=e;im=k}}
  if(max<1e-4)return{deb:0,fin:0,max:0,bruit:0};
  /* le bruit de la pièce : le niveau en dessous duquel la prise ne passe que le dixième de son temps */
  let bruit=0;if(brut){const L=new Float32Array(Math.floor(n/32));for(let k=0;k<L.length;k++)L[k]=env[k*32];L.sort();bruit=L[Math.floor(L.length*.1)]||0;if(max<bruit*4)return{deb:0,fin:0,max:0,bruit}}
  const bas=Math.max(max*.08,Math.min(bruit*3,max*.3)),basFin=Math.max(max*.045,Math.min(bruit*2.5,max*.25));
  /* le début : en reculant depuis le sommet, le dernier instant encore calme */
  /* une phrase a des silences entre ses mots : on les tolère (0,4 s), et son moment le plus fort peut être à la fin */
  const long=garde>1.5,trou=fe*(long?.4:.09);let deb=im;const loin=Math.max(0,im-Math.round(fe*Math.max(.7,garde)));while(deb>loin&&env[deb]>bas)deb--;
  /* s'il y a eu un autre son juste avant (une syllabe d'attaque), on le garde : on continue tant que ça ne reste pas calme 90 ms (0,4 s pour une phrase) */
  for(;;){let k=deb,calme=0;while(k>loin&&calme<trou){k--;calme=env[k]<bas*1.5?calme+1:0;if(!calme&&env[k]>max*.25)break}if(k>loin&&env[k]>max*.25){deb=k;while(deb>loin&&env[deb]>bas)deb--}else break}
  deb=Math.max(0,deb-Math.round(fe*.012));
  const lim=Math.min(n,deb+Math.round(fe*garde));let fin=deb,calme=0;for(let k=deb;k<lim;k++){if(env[k]>basFin){fin=k;calme=0}else if(++calme>(long?fe*.45:fe*.22)&&k>im)break}
  fin=Math.min(lim,fin+Math.round(fe*.05));return{deb,fin,max,bruit}}
if(typeof module!=='undefined')module.exports={ROLES,ROLE,KITS,STYLES,partition,sectionA,decoupe,nbPistes,sonsParJoueur,motDe};
