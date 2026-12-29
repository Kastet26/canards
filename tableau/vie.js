/* Le tableau vivant : sa vie de soirée, greffée sur tableau.js (window.TABLEAU).
   - Les humeurs : selon l'heure, il est guindé, taquin, déchaîné, fatigué, puis bon à ramasser (HUMEURS).
   - Ses oreilles (oreilles.js, micro facultatif) : il sursaute aux cris, veut savoir ce qui fait rire, danse sur la musique.
   - Les commentaires sur les invités : des prénoms donnés par l'hôte (réglages) ou pris au classement, glissés dans ses phrases.
   - Minuit : compte à rebours, et « Bonne année ! » dans la nuit du 31 décembre.
   Réglages (REGL) : micro, bavard (0 jamais, .5 souvent, 1, 2 rarement), piquant (1 taquin, 0 gentil), invites (prénoms séparés par des virgules). */
(()=>{'use strict';
const A=window.TABLEAU,T=TEXTES,R=A.REGL,{pioche,alea,VITE}=A;
const $=id=>document.getElementById(id);

/* ================= les humeurs ================= */
/* de : heure où l'humeur commence ; fond : expression de fond ; manies : ses petits gestes ; bavard : il parle plus ou moins */
const HUMEURS=[
  {id:'epave',de:3.5,fond:{paup:.42,pitch:.22,moue:.25,reveur:1},manies:['baille','baille','dedain','sourit'],bavard:1.6},
  {id:'jour',de:6,fond:{},manies:['clin','sourit','dedain','louche','sourit'],bavard:1.4},
  {id:'debut',de:18.5,fond:{sourcilG:.15},manies:['dedain','sourit','clin','dedain','sourit'],bavard:1},
  {id:'chauffe',de:21,fond:{sourire:.35},manies:['clin','sourit','gonfle','louche','clin','langue'],bavard:.85},
  {id:'folie',de:23,fond:{sourire:.75,sourcilG:.25,sourcilD:.25},manies:['clin','langue','gonfle','louche','rire','sourit','langue'],bavard:.65},
  {id:'fatigue',de:1.5,fond:{paup:.26,pitch:.1,sourire:.1,reveur:1},manies:['baille','sourit','baille','dedain','clin'],bavard:1.25}];
const heure=()=>{const d=A.maintenant();return d.getHours()+d.getMinutes()/60};
const parId=id=>HUMEURS.find(x=>x.id===id);
function humeurDe(h){return parId(h<1.5?'folie':h<3.5?'fatigue':h<6?'epave':h<18.5?'jour':h<21?'debut':h<23?'chauffe':'folie')}
let humeur=null;
function regleHumeur(annonce){
  const u=humeurDe(heure());if(u===humeur)return;const avant=humeur;humeur=u;
  for(const k in A.HUM)delete A.HUM[k];Object.assign(A.HUM,u.fond);
  A.manies=u.manies.filter(g=>g!=='langue'||R.farces>1);
  if(annonce&&avant&&A.libre()&&T.humeurs[u.id].entree.length)A.parle(pioche(T.humeurs[u.id].entree),2)}

/* ================= les invités ================= */
const propre=s=>s.trim().replace(/\s+/g,' ').slice(0,16);
function invites(){const l=(R.invites||'').split(/[,;\n]+/).map(propre).filter(x=>x.length>1),vus=new Set(l.map(x=>x.toLowerCase()));
  for(const c of A.classe()){const n=propre(c.n);if(n.length>1&&!vus.has(n.toLowerCase())){vus.add(n.toLowerCase());l.push(n)}}return l}
/* chacun son tour : on vide un sac de prénoms avant d'en reprendre un */
let sacNoms=[];const sacs={};
function unNom(sauf){const l=invites().filter(n=>n!==sauf);if(!l.length)return'';sacNoms=sacNoms.filter(n=>l.includes(n));if(!sacNoms.length)sacNoms=l.slice().sort(()=>Math.random()-.5);return sacNoms.pop()}
function tire(cle,liste){let s=sacs[cle];if(!s||!s.length)s=sacs[cle]=liste.slice().sort(()=>Math.random()-.5);return s.pop()}
const avec=(txt,n,m)=>txt.replace(/\{n\}/g,n).replace(/\{m\}/g,m||'');
/* une phrase d'une liste « avec prénom » si l'on connaît des invités (deux fois sur trois), sinon de la liste sans prénom */
function phrase(cle,sans,nomme){const n=nomme&&nomme.length&&Math.random()<.66?unNom():'';return n?avec(tire(cle+'N',nomme),n):tire(cle,sans)}

/* un commentaire sur les invités : il se penche, regarde à droite et à gauche, et lâche sa phrase */
A.GESTES.confie=(a,txt)=>async()=>{a.pose({zoom:.45,regard:[-.9,0],sourcilG:.7,fixe:1});SON.psst();await a.t(520);a.pose({regard:[.9,0]});await a.t(520);a.pose({regard:[0,.1],sourire:.6,paup:.18});A.parle(txt,3,{alerte:1});await a.t(3600);a.pose({zoom:0,clinD:1});await a.t(380);a.pose({clinD:0});await a.t(500)};
function commentaire(){
  const l=invites(),C=T.commentaires,c=A.classe();let txt;
  if(!l.length)txt=tire('sansNom',C.sansNom);
  else{const x=Math.random();
    if(c.length>1&&x<.1)txt=avec(tire('champion',C.champion),propre(c[0].n));
    else if(l.length>1&&R.piquant&&x<.3){const n=unNom();txt=avec(tire('duo',C.duo),n,unNom(n))}
    else if(x<.42)txt=tire('sansNom',C.sansNom);
    else txt=avec(R.piquant?tire('piquant',C.piquant):tire('gentil',C.gentil),unNom())}
  return A.geste('confie',2,txt)}

/* ================= ses oreilles ================= */
const danse={a:0,t0:0,tempo:.5,phase:0,vu:0};
const dernier={};const pas=(cle,s)=>{const t=A.temps;if(t-(dernier[cle]||-1e9)<s/Math.min(VITE,4))return false;dernier[cle]=t;return true};
function entend(nom,d){
  A.presence.touche=Math.max(A.presence.touche,A.temps-12);        // du bruit : il y a du monde (sans relancer le délai « on vient de me toucher »)
  if(A.occupe)return;
  if(A.dort){if(nom==='cri'||nom==='vacarme'){A.reveille();setTimeout(()=>A.parle(pioche(T.entend.reveil),4),900)}return}
  const E_=T.entend,l=invites();
  if(nom==='cri'&&pas('cri',14)){A.geste('sursaut',3);A.parle(phrase('cri',E_.cri,l.length?E_.criNom:null),3)}
  else if(nom==='brouhaha'&&pas('brouhaha',50)&&A.libre()){A.geste('rire',2);A.parle(phrase('brouhaha',E_.brouhaha,E_.brouhahaNom),2)}
  else if(nom==='vacarme'&&pas('vacarme',170)&&A.libre()){A.geste('dedain',2);A.parle(tire('vacarme',E_.vacarme),2)}
  else if(nom==='silence'&&pas('silence',260)&&A.libre()){A.geste('innocent',2);A.parle(tire('silence',E_.silence),2)}
  else if(nom==='musique'){danse.tempo=(d&&d.tempo)||.5;danse.t0=A.temps;if(pas('musique',120)&&A.libre()){A.geste('sourit',2);A.parle(phrase('musique',E_.musique,E_.musiqueNom),2)}}
  else if(nom==='temps'){danse.vu=A.temps;if(OREILLES.etat.tempo)danse.tempo+=(OREILLES.etat.tempo-danse.tempo)*.3;
    // on recale le balancement sur le coup entendu
    const p=((A.temps-danse.t0)/danse.tempo)%1;danse.t0+=(p<.5?p:p-1)*danse.tempo*.35}
  else if(nom==='finMusique'&&pas('finMusique',90)&&A.libre()&&danse.a>.3)A.parle(tire('finMusique',E_.finMusique),2)}
OREILLES.sur=entend;
/* il danse : la tête marque les temps, les épaules suivent, plus fort quand la fête bat son plein */
A.apres.push((dt,E)=>{
  const veut=OREILLES.etat.musique&&!A.dort&&!A.G.fixe&&A.scene!=='boude'?1:0;danse.a+=(veut-danse.a)*Math.min(1,dt*(veut?1.2:2.5));
  if(danse.a<.01)return;const k=danse.a*(humeur&&humeur.id==='folie'?1.25:humeur&&(humeur.id==='fatigue'||humeur.id==='epave')?.5:.85),p=(A.temps-danse.t0)/danse.tempo*Math.PI*2;
  E.pitch+=k*.34*Math.max(0,Math.cos(p))**2;E.rot+=k*.034*Math.sin(p/2);E.tx+=k*7*Math.sin(p/2);E.ty+=k*5*Math.abs(Math.sin(p/2));E.yaw+=k*.25*Math.sin(p/4);
  E.sourire=Math.max(E.sourire,k*.8);E.sourcilG+=k*.25*Math.max(0,Math.cos(p));E.sourcilD+=k*.25*Math.max(0,Math.cos(p))});

/* ================= minuit ================= */
const fete={compte:-1,fait:'',jusqu:0};
function minuit(){
  const d=A.maintenant(),s=d.getHours()*3600+d.getMinutes()*60+d.getSeconds(),reste=86400-s,jour=d.toDateString();
  if(reste<=75&&reste>12&&fete.fait!==jour+'a'){fete.fait=jour+'a';A.dit(T.minuit.avant,6,{long:1,alerte:1});A.geste('alerte',3)}
  if(reste<=10&&reste>0&&fete.compte!==reste){fete.compte=reste;A.dit({b:String(reste),grave:1,gros:1},7);SON.tic();if(reste<=3)SON.toc()}
  const hier=new Date(d.getTime()-30e3);
  if(s<30&&fete.fait!==jour&&hier.getDate()!==d.getDate()){fete.fait=jour;fete.compte=-1;
    const an=d.getMonth()===0&&d.getDate()===1;
    if(A.dort)A.reveille();
    for(let i=0;i<12;i++)setTimeout(()=>SON.gong(),i*(an?260:900));
    if(an){SON.fanfare();A.dit(T.minuit.anCartel,7,{long:1,alerte:1});setTimeout(()=>{A.geste('rire',5);A.parle(T.minuit.an,6,{long:1})},700);
      A.montre('chapeau',1);A.montre('confettis',1);A.montre('confettis2',1);fete.jusqu=A.temps+900/Math.min(VITE,6);
      const c=A.calques.getBoundingClientRect();for(let i=0;i<40;i++)setTimeout(()=>{const e=A.marque('eclat',Math.random()*c.width,Math.random()*c.height*.7),a=Math.random()*6.3,q=alea(6,20);e.style.setProperty('--dx',Math.cos(a)*q+'vmin');e.style.setProperty('--dy',Math.sin(a)*q+'vmin')},i*90)}
    else{A.dit({b:'Minuit',s:'L’heure où les tableaux font ce qu’ils veulent.',grave:1},6,{long:1});setTimeout(()=>{A.geste('innocent',3);A.parle(T.minuit.autre,5)},600)}}
  if(fete.jusqu&&A.temps>fete.jusqu){fete.jusqu=0;const g=A.chg&&A.chg.c.obj||[];for(const n of['chapeau','confettis','confettis2'])if(!g.includes(n))A.montre(n,0)}}
A.fete=fete;

/* ================= le fil de la soirée ================= */
let prochainMot=0,prochainCom=0,tour=0;
A.surRegie.push(()=>{
  regleHumeur(true);minuit();
  const t=A.temps,b=R.bavard;if(!b)return;
  if(!prochainMot){prochainMot=t+alea(35,60)/VITE;prochainCom=t+alea(70,110)/VITE}
  if(!A.libre()||A.attente||t<A.parleJusqu+4||A.G.fixe)return;
  // sans personne autour (ni doigt ni bruit depuis longtemps), il se tait ; sans micro on ne sait pas, alors il parle un peu moins
  const seul=t-A.presence.touche>600/VITE;if(seul&&OREILLES.etat.actif)return;
  const k=b*humeur.bavard*(seul?2:1)/VITE;
  if(t>prochainCom){prochainCom=t+alea(150,230)*k;prochainMot=Math.max(prochainMot,t+40*k);commentaire();return}
  if(t>prochainMot){prochainMot=t+alea(80,130)*k;A.parle(tire('hum-'+humeur.id,T.humeurs[humeur.id].mots),1);if(tour++%2)A.geste(pioche(['sourit','dedain','clin']),1)}});
regleHumeur(false);
Object.assign(A,{invites,commentaire,entend,danse,minuit,HUMEURS});Object.defineProperty(A,'humeur',{get:()=>humeur.id});
})();
