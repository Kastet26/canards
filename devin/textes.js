/* Tout ce que dit le devin, et les questions posées aux invités : le fichier à modifier pour changer les mots.
   Les questions sur les personnages sont dans outils/base/questions.txt, une par ligne. */
'use strict';
window.DIT={
  titre:'Pense à quelqu’un',
  sous:['Une célébrité, un héros de film ou de dessin animé. Je pose des questions, et je trouve.','Vivant ou mort, vrai ou inventé, peu importe. Garde son nom pour toi.','Enfermé dans cette boule depuis 1782, j’ai eu le temps d’apprendre. Je trouverai.','Même quelqu’un qui est ici ce soir, s’il s’est présenté à moi.'],
  pret:'Ça y est, j’y pense',presente:'Me présenter au devin',
  /* quand une réponse vient de tomber */
  apres:{oui:['Tiens donc.','Je m’en doutais.','Une étoile s’éteint… plusieurs, même.','Ah. Ça change tout.'],non:['Bien.','Adieu, ceux-là.','Ça fait de la place dans le ciel.','Dommage, j’avais une piste.'],moyen:['Plutôt… c’est vague.','Hmm. Admettons.','Tu hésites, je le vois.'],sais:['Tu y penses vraiment ?','Je fais sans toi, alors.','Mon chat aurait su.']},
  proche:['Je sens quelque chose…','La fumée prend forme…','Ne me regarde pas comme ça, je brûle.'],
  loin:['Tu me donnes du mal.','C’est qui, ce phénomène ?'],
  tue:'La question qui tue',
  voit:['Ne dis plus rien…','Je le vois…','Une étoile tombe…'],
  nom:'C’est…',juste:'C’est bien ça',faux:'Raté',
  rate:['Je n’ai pas dit mon dernier mot.','C’était un échauffement.','La fumée m’a menti. On continue.'],
  gagne:['Facile.','Et sans les mains.','La boule ne ment jamais.','Je l’ai vu venir.','Pas rouillé, hein ?'],   // courts : au-dessus du nom
  langue:'Je donne ma langue au chat',quiEtait:'À qui pensais-tu ?',
  donne:n=>`Une question dont la réponse est oui, rien que pour ${n} ?`,donneEx:'A-t-il marché sur la Lune ?',
  retenu:n=>`${n}. Je m’en souviendrai.`,
  la:'Tu es encore là ?',
  bonjour:'Comment t’appelles-tu ?',truc:'Ce que tout le monde sait de toi',connu:n=>`Je te connais, maintenant, ${n}.`,connuSous:'Tes amis peuvent penser à toi : je te trouverai.'};
/* dix petites questions à chaque invité : neuf oui ou non, puis « ce que tout le monde sait de toi ».
   e : la question qu'on lui pose ; id : la question du jeu qui s'en sert ; j : comment le devin la pose ensuite aux autres (sinon, elle est déjà dans la base) ; o, n : chances de « oui » s'il répond oui ou non */
window.INVITES={questions:[
  {id:'femme',e:'Es-tu une femme ?',o:.98,n:.02},
  {id:'lunettes',e:'Portes-tu des lunettes ce soir ?',o:.96,n:.05},
  {id:'longs',e:'As-tu les cheveux longs ?',o:.94,n:.05},
  {id:'barbe',e:'As-tu une barbe ou une moustache ?',o:.94,n:.02},
  {id:'moins40',e:'As-tu moins de 40 ans ?',o:.96,n:.05},
  {id:'i_couple',e:'Es-tu là ce soir en couple ?',j:'Ton personnage est-il ici ce soir en couple ?',o:.95,n:.05},
  {id:'i_danse',e:'Danses-tu dès la première chanson ?',j:'Danse-t-il dès la première chanson ?',o:.92,n:.08},
  {id:'i_retard',e:'Arrives-tu toujours en retard ?',j:'Arrive-t-il toujours en retard ?',o:.92,n:.08},
  {id:'i_rire',e:'T’entend-on rire depuis l’autre pièce ?',j:'L’entend-on rire depuis l’autre pièce ?',o:.92,n:.08}],
 ici:'Ton personnage est-il ici, ce soir, avec nous ?',
/* ce que l'invité choisit, puis la question unique du devin. Chacun ne sert qu'une fois */
 trucs:[['Je raconte toujours la même histoire','Ton personnage raconte-t-il toujours la même histoire ?'],['Je ne sais pas perdre','Ton personnage est-il mauvais perdant, au point de renverser le plateau ?'],['J’ai toujours faim','Ton personnage a-t-il encore faim en sortant de table ?'],['Je perds mes clés','Ton personnage a-t-il perdu ses clés cette année, plusieurs fois ?'],
  ['Je m’endors sur le canapé','Ton personnage finit-il les soirées endormi sur un canapé ?'],['Je filme tout','Ton personnage filme-t-il tout avec son téléphone ?'],['Je chante faux, mais fort','Ton personnage chante-t-il faux, mais avec le cœur ?'],['Je connais un bon plan pour tout','Ton personnage a-t-il un bon plan pour tout, et un cousin qui connaît quelqu’un ?'],
  ['Je parle avec les mains','Faut-il éloigner les verres quand ton personnage raconte quelque chose ?'],['J’ai toujours froid','Ton personnage garde-t-il son pull, même à côté du radiateur ?'],['Je pars toujours en dernier','Faut-il mettre ton personnage dehors à la fin des soirées ?'],['Je dis « j’arrive » depuis mon lit','Ton personnage dit-il « j’arrive » alors qu’il est encore chez lui ?'],
  ['Je corrige tout le monde','Ton personnage dit-il souvent « non, mais en fait… » ?'],['Je pleure devant les films','Ton personnage pleure-t-il devant les films, même les dessins animés ?'],['Je bois mon café à toute heure','Ton personnage a-t-il plus de café que de sang ?'],['Je gagne à tous les jeux','Les autres refusent-ils parfois de jouer contre ton personnage ?'],
  ['J’ai une anecdote sur tout','Ton personnage a-t-il une anecdote sur tout, même sur les agrafes ?'],['Je cuisine pour dix','Ton personnage cuisine-t-il toujours pour dix, même à trois ?'],['Je me perds avec un GPS','Ton personnage réussit-il à se perdre avec un GPS ?'],['Je ris à mes propres blagues','Ton personnage rit-il de ses blagues avant de les finir ?'],
  ['J’achète des choses inutiles','Ton personnage achète-t-il des appareils qui ne servent qu’une fois ?'],['Je suis incollable en musique','Ton personnage reconnaît-il une chanson en deux notes ?'],['Je connais tout le monde','Ton personnage croise-t-il quelqu’un qu’il connaît, même en vacances ?'],['Je suis très, très calme','Ton personnage reste-t-il calme même quand tout brûle ?']]};
