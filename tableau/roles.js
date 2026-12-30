/* Le tableau vivant : il change de personnage.
   De temps en temps le noir se fait une demi-seconde, et quand la lumière revient il est quelqu'un d'autre :
   un capitaine, une duchesse, un détective, un grand chef, un bébé grognon. Chaque personnage a ses accessoires
   (img/accessoires.webp, faits par outils/objets.py et outils/accessoires.py), son cartel, sa mine, sa voix et ses phrases.
   Au bout de quelques minutes il redevient lui-même, puis en essaie un autre.
   Ajouter un personnage : une entrée dans ROLES. obj : accessoires portés ; sans : changements du jeu mis de côté
   pendant ce temps (ceux qui se poseraient au même endroit) ; mine : ce qui s'ajoute à son visage ; ton : hauteur de la voix.
   Essais : TABLEAU.devient('capitaine'), TABLEAU.devient(null). Réglage : « Il change de personnage ». */
(()=>{
'use strict';
const A=window.TABLEAU,R=A.REGL,T=TEXTES,VITE=A.VITE,alea=A.alea,pioche=A.pioche;
if(R.roles===undefined)R.roles=1;
const TITRE={b:T.titre.b,s:T.titre.s};
const ROLES={
  capitaine:{titre:['Le capitaine','Terreur des sept mers · n’a jamais quitté ce mur'],obj:['tricorne','anneau','pirate'],sans:['pirate','beret','chapeau','confettis','perle','clin'],
    mine:{sourcilG:.9,moue:.25},ton:.8,geste:'dedain',
    entree:['Mille sabords ! Appelez-moi Capitaine.','À l’abordage ! Enfin, dès que quelqu’un me décroche.','Moussaillons ! Le capitaine est sur le pont.'],
    mots:['Qui a touché à mon trésor ? Je vous préviens, je vois tout. D’un œil.','Larguez les amarres ! Non ? Bon. Passez-moi au moins les chips.','J’ai connu des tempêtes plus calmes que cette soirée.','Le premier qui renverse son verre nettoie le pont.','Un perroquet. Il me manque un perroquet. Quelqu’un veut bien faire le perroquet ?','Cap sur le buffet, et que ça saute !','Mon bandeau ? Un duel. Contre une punaise. J’ai perdu.','À fond de cale, celui ou celle qui a mangé le dernier toast !','Terre en vue ! Ah non, c’est le canapé.'],
    sortie:['Le capitaine se retire dans sa cabine.','Assez navigué. J’ai le mal de mur.']},
  duchesse:{titre:['La duchesse','Très vexée · depuis 1530'],obj:['couronne','perle'],sans:['chapeau','perle','confettis'],
    mine:{sourcilG:.5,sourcilD:.5,paup:.22,moue:.5},ton:1.32,geste:'dedain',
    entree:['Inclinez-vous. Plus bas. Voilà. C’est mieux.','On m’annonce, d’habitude. Tant pis. Je suis la duchesse.','Qui a laissé entrer tous ces gens chez moi ?'],
    mots:['De mon temps, on ne dansait pas. On glissait.','Ces petits gâteaux sont-ils pour moi ? Tous ? Parfait.','Je ne suis pas vexée. Je note. C’est différent.','Quelqu’un a ri. J’exige de savoir pourquoi.','On ne dit pas « ouais ». On dit « certes ».','Cette musique manque cruellement de clavecin.','Ma couronne penche ? C’est la mode. Vous n’y connaissez rien.','Vous. Oui, vous. Votre révérence laisse à désirer.','Je m’ennuie. Que quelqu’un fasse une bêtise, vite.'],
    sortie:['La duchesse se retire. Ne pleurez pas tous à la fois.','Je vous laisse. J’ai des gens à ignorer ailleurs.']},
  detective:{titre:['Le détective','Sur une affaire · ne pas déranger'],obj:['monocle','pipe'],sans:['lunettes','clin','langue','baiser'],
    mine:{sourcilD:1.1,paup:.12},ton:.9,geste:'innocent',
    entree:['Que personne ne sorte. Il y a un coupable dans cette pièce.','Élémentaire. Je mène l’enquête, à présent.','Hum. Très intéressant. Continuez, faites comme si je n’étais pas là.'],
    mots:['Il manque trois chips dans ce bol. J’ai ma petite idée.','Vous, près du buffet : vos mains. Montrez-moi vos mains.','Le coupable revient toujours vers le saladier.','J’ai relevé des miettes. Elles mènent au canapé.','Quelqu’un ici a un alibi en béton. C’est louche.','Je note tout. Surtout qui se ressert.','L’arme du crime : une cuillère à dessert. J’en étais sûr.','Ne touchez à rien. Sauf à moi, à la rigueur. Poliment.','Un indice : la personne coupable a ri il y a moins d’une minute.'],
    sortie:['Affaire classée. C’était le chat. Il n’y a pas de chat ? Affaire rouverte.','L’enquête piétine. Je redeviens un simple chef-d’œuvre.']},
  chef:{titre:['Le grand chef','Trois étoiles · zéro cuisine'],obj:['toque','moustache'],sans:['chapeau','moustache','confettis'],
    mine:{sourire:.5,sourcilG:.4},ton:1.05,geste:'sourit',
    entree:['En cuisine ! Enfin, vous. Moi, je supervise.','Chef ! Oui chef ! Allez, tous ensemble : oui chef !','On m’a dit qu’il y avait un buffet. Je viens juger.'],
    mots:['Qui a mis de l’ananas là-dessus ? Dénoncez-vous.','Ça manque de sel. Je le sens d’ici. Je n’ai pourtant pas de nez qui marche.','Un toast, ça se mange en une bouchée. Pas en quatre.','Cette sauce… qui l’a faite ? C’est pour un ami.','On ne touche pas au gâteau avant mon signal. Voilà mon signal.','Vous appelez ça un apéritif ? Moi j’appelle ça un bon début.','Le secret, c’est le beurre. Le deuxième secret, c’est encore du beurre.','Je donne un neuf sur dix au buffet. J’enlève un point : je ne peux pas y goûter.','Quelqu’un lèche la cuillère. Je l’ai vu. Bravo, c’est le métier qui rentre.'],
    sortie:['Le service est terminé. Je rends ma toque.','Fermeture des cuisines. Il reste des chips.']},
  bebe:{titre:['Le bébé grognon','Quatre cent quatre-vingt-seize ans · presque propre'],obj:['tetine'],sans:['langue','sourire','baiser','moustache'],
    mine:{joues:.45,sourcilG:-.5,sourcilD:-.5,moue:.3},ton:1.75,geste:'dedain',
    entree:['Areuh. Voilà. C’est tout ce que j’ai à dire.','Ouin ! Non, je plaisante. Quoique.','Gaga. Gougou. Faites pas cette tête, vous étiez pareils.'],
    mots:['Veux pas dormir. Veux rester à la fête.','Encore ! Encore la musique ! Encore !','C’est à moi. Ça aussi. Et ça. Tout est à moi.','Pas sommeil. Pas du tout. Juste les yeux qui piquent.','Quelqu’un a pris mon doudou. Je compte jusqu’à trois. Je sais pas compter.','Areuh ? Areuh. Voilà, on s’est tout dit.','Gâteau. Gâteau ? GÂTEAU.','On me dit jamais rien, à moi. Qui a fait une bêtise ? Racontez.','Je boude. Prévenez-moi quand il y a du dessert.'],
    sortie:['Dodo. Mais c’est moi qui décide.','Fini bébé. J’ai grandi d’un coup, ça arrive.']},
};
let role=null,sac=[],prochain=0,motSuivant=0,enCours=false;const dits={};
const noir=document.createElement('div');noir.id='noir';A.calques.parentNode.insertBefore(noir,A.calques);
function tire(id,L){let s=dits[id];if(!s||!s.length){s=dits[id]=L.slice();for(let i=s.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[s[i],s[j]]=[s[j],s[i]]}}return s.pop()}
function habille(r,oui){for(const n of r.obj){const g=A.chg&&A.chg.c.obj||[];if(oui||!g.includes(n))A.montre(n,oui,true)}}
/* le changement à vue : noir, on l'habille, lumière */
function devient(id,net){
  const r=id?ROLES[id]:null;if(id&&!r)return false;if(enCours&&!net)return false;
  const fait=()=>{
    if(role)habille(role,0);
    role=r?Object.assign({id},r):null;
    if(r){if(A.chg&&(r.sans.includes(A.chg.id)||(A.chg.c.obj||[]).some(n=>r.obj.includes(n))))A.oteCh(true);habille(r,1)}
    T.titre.b=r?r.titre[0]:TITRE.b;T.titre.s=r?r.titre[1]:TITRE.s;A.ton=r?r.ton:1;A.dit(T.titre,3);
    motSuivant=A.temps+alea(40,70)/VITE};
  if(net){fait();return true}
  enCours=true;const ancien=role;
  if(ancien){A.parle(tire('s-'+ancien.id,ancien.sortie),4)}else{A.geste('innocent',3);SON.psst()}
  setTimeout(()=>{noir.classList.add('la');SON.hum&&SON.hum();
    setTimeout(()=>{fait();
      setTimeout(()=>{noir.classList.remove('la');SON.gong();enCours=false;
        if(r)setTimeout(()=>{A.geste(r.geste,3);A.parle(tire('e-'+id,r.entree),5)},700);
        else setTimeout(()=>A.parle(pioche(['Me revoilà. Vous m’avez manqué ? Ne répondez pas.','C’est moi. Le vrai. L’original.','Ouf. On est quand même mieux en soi-même.']),4),700)},500)},600)},ancien?Math.min(6000,3500):900);
  return true}
const libre=()=>A.libre()&&!A.attente&&!A.dort&&!A.G.fixe&&!(A.fete&&(A.fete.jusqu||A.fete.compte>0))&&A.temps>A.parleJusqu+2;
A.surRegie.push(()=>{
  const t=A.temps;
  if(role&&A.fete&&A.fete.jusqu){devient(null,true);prochain=t+alea(300,420)/VITE;return}       // à minuit, il fait la fête en personne
  if(!R.roles){if(role&&!enCours)devient(null,true);prochain=0;return}
  if(!prochain)prochain=t+alea(170,230)*R.roles/VITE;
  if(enCours||!libre())return;
  if(t>prochain){
    if(role){devient(null);prochain=t+alea(170,260)*R.roles/VITE}
    else{if(!sac.length){sac=Object.keys(ROLES).filter(k=>ROLES[k].obj.every(n=>window.TABLEAU_ACC[n]));for(let i=sac.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[sac[i],sac[j]]=[sac[j],sac[i]]}}
      const id=sac.pop();if(id){devient(id);prochain=t+alea(240,330)/VITE}}
    return}
  // ses phrases de personnage
  if(role&&R.bavard&&t>motSuivant){motSuivant=t+alea(55,85)*R.bavard/VITE;A.parle(tire('m-'+role.id,role.mots),2);if(Math.random()<.5)A.geste(role.geste,1)}});
/* sa mine de personnage s'ajoute à ce qu'il fait */
let dose=0;A.apres.push((dt,E)=>{dose+=((role&&!A.dort?1:0)-dose)*Math.min(1,dt*2);if(dose<.01||!role)return;for(const k in role.mine)if(k in E)E[k]+=role.mine[k]*dose});
A.interdit=id=>!!role&&role.sans.includes(id);
A.devient=devient;A.ROLES=ROLES;Object.defineProperty(A,'role',{get:()=>role?role.id:null});Object.defineProperty(A,'roleEnCours',{get:()=>enCours});
A.roles={get prochain(){return prochain},set prochain(v){prochain=v}};
const sel=document.getElementById('rRoles');if(sel){sel.value=String(R.roles);sel.onchange=e=>{R.roles=+e.target.value;A.garde();prochain=0}}
})();
