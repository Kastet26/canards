/* La bille géante : l'écran projeté au sol, ou au mur et sur une télé (MUR : tout le monde regarde du même côté, on ne demande plus le bord).
   Un grand labyrinthe à bille en bois, vu de dessus. Chaque invité scanne le QR code et dit de quel côté de l'image il se tient :
   son téléphone, tenu à plat, devient une commande. Le plateau penche selon la MOYENNE de tous les téléphones, mesurés soixante fois
   par seconde et reçus en liaison directe (voir ../serveur/direct.js). La bille roule, cogne les baguettes, tombe dans les trous.
   Cinq plateaux à traverser avec une réserve de billes commune : tout le monde gagne ou perd ensemble. Personne au PC, tout s'enchaîne seul. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),reel=()=>performance.now()/1000,
  melangeL=L=>{const a=[...L];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const PARAM=new URLSearchParams(location.search),LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('bi_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('bi_code',code)}
const NMAX=12,NPL=5,RB=LABY.R_BILLE,WM=LABY.W_MUR,RP=LABY.R_POT,COTES=SCENE.COTES,RANGS=LABY.RANGS,F1='"Alfa Slab One","Arial Black",sans-serif',F2='"Zilla Slab",Georgia,serif';
/* la bille : frottement de roulement, freinage de l'air, rebond sur le bois, force commune des téléphones, durée d'un tour de pilote */
const MU=.16,FREIN=.5,REBOND=.36,GAIN=1.2,TPIL=8,OR='#e8b85a',CREME='#f6ead2';

/* les règles tirées au sort : une par plateau, annoncée avant le départ */
const REGLES={
  ensemble:{e:'🤝',t:'Tous ensemble',s:'Tout le monde pilote en même temps : le plateau suit la moyenne de vos téléphones. Mettez-vous d’accord à voix haute !',c:'Tous ensemble : penchez dans le même sens',tel:'Tout le monde pilote : penche dans le même sens que les autres.'},
  tour:{e:'🎯',t:'Chacun son tour',s:'Un seul pilote à la fois : celui dont le prénom s’allume, pendant huit secondes. Les autres le guident à la voix !',c:'Chacun son tour : seul le prénom allumé pilote',tel:'Un seul pilote à la fois. Quand ton téléphone vibre, c’est à toi !',min:2,lent:1},
  equipes:{e:'✂️',t:'Commandes coupées en deux',s:'Chacun n’a plus qu’une seule commande : gauche-droite, ou avant-arrière. Regardez votre téléphone, puis parlez-vous !',c:'Une seule commande chacun : regardez votre téléphone',tel:'',min:2,lent:1},
  noir:{e:'🔦',t:'Panne de courant',s:'Regardez bien le chemin : la lumière va s’éteindre ! Il ne restera que la lueur autour de la bille.',c:'Panne de courant : suivez la lueur de la bille',tel:'La lumière s’éteint : seule la bille éclaire son chemin.',lent:1},
  miroir:{e:'🙃',t:'Le monde à l’envers',s:'Toutes les commandes sont inversées : penchez à gauche pour aller à droite, et vers vous pour avancer !',c:'Tout est inversé : penchez du côté opposé',tel:'Tout est inversé : penche du côté opposé !',lent:1},
  savon:{e:'🧼',t:'Bille savonnée',s:'La bille file presque deux fois plus vite et freine mal. Tout en douceur, sans à-coups !',c:'Bille savonnée : tout en douceur',tel:'La bille file très vite : penche tout doucement.'},
  houle:{e:'🌊',t:'Mer agitée',s:'Le plateau tangue tout seul, comme sur un bateau. Compensez la houle tous ensemble !',c:'Mer agitée : compensez la houle',tel:'Le plateau tangue tout seul : compense la houle.'}};
const PLOUF=['Plouf !','Aïe !','Dans le trou !','Oh non !','Patatras !','Raté !','Glouglou !'];
/* gages : pour le plus maladroit de la partie, ou pour toute l'équipe quand personne ne se détache */
const GAGES=['traverse la pièce en funambule, bras écartés, sur une ligne imaginaire.','roule par terre comme une bille, d’un bord de l’image à l’autre.','tient en équilibre sur un pied pendant vingt secondes, les yeux fermés.','imite une bille de flipper qui rebondit sur trois invités.',
  'présente ses excuses à la bille, un genou à terre, la voix tremblante.','garde un coussin en équilibre sur la tête jusqu’à la fin de la prochaine partie.','rejoue la chute de la bille au ralenti, bruitages compris.','sert à boire à toute l’équipe, sans renverser une goutte.',
  'fait dix pas en arrière les yeux fermés, en se laissant guider à la voix.','tourne cinq fois sur place, puis marche tout droit jusqu’au mur.','raconte en trente secondes sa plus belle maladresse.','donne un surnom de champion à chaque coéquipier.',
  'joue la prochaine partie en tenant son téléphone de la main la moins habile.','commente la prochaine partie comme un match de foot, pendant une minute.'];
const GAGES_TOUS=[MUR?'Tout le monde fait la ola devant l’écran, trois fois de suite.':'Tout le monde fait la ola autour de l’image, trois fois de suite.',MUR?'Tous en file indienne : un tour de la pièce en roulant des épaules comme des billes.':'Tous en file indienne : un tour de l’image en roulant des épaules comme des billes.','Chacun félicite son voisin de gauche pour sa plus belle maladresse.','Minute de silence pour les billes perdues… en gardant son sérieux.','Tout le monde penche à gauche, puis à droite, comme le plateau : cinq fois, en chœur.'];

/* ---------- état ---------- */
const J=new Map();let ph='',t0=0,TJ=0,departA=0,plein=false,relaisOk=-1,rang=clamp(parseInt(ls('bi_rang')??'0')||0,0,3),lect=clamp(parseInt(ls('bi_lect')??'0')||0,0,2);
let C=11,Rr=5,niv=null,face=null,pl=0,billes=0,regles=[],regle='ensemble',rep=-1,chutes=0,chutesTot=0,tReste=0,tPartie=0,tJeu=0,pilote=null,tPil=0,ordre=[],inc=[0,0],auto=false,forceAuto=false;
let msg=null,evt=['',0,''],gage='',fautif=null,resultat='',bonus=false,derTic=0,derToc=0,voile=0,noirOn=false,sansJoueur=0,retard=null,alerteT=[];
const B={x:0,z:0,vx:0,vz:0,y:RB,etat:'absente',t:0,trou:null,apres:'roule',ri:0,ech:1};
const lecture=txt=>Math.max(8,txt.split(' ').length*.55+3.5)*[1,1.4,1.8][lect];
let record=null;try{record=JSON.parse(ls('bi_record')||'null')}catch(e){}

/* ---------- joueurs ---------- */
const humains=()=>[...J.values()],actifs=()=>{const T=reel();return humains().filter(p=>T-p.tEch<1.5).sort((a,b)=>a.arr-b.arr)};
function nettoieNom(n){return String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Joueur'}
function nouveau(id,n,k){return{id,n,k,vu:reel(),arr:reel(),s:-1,dx:0,dy:0,tEch:0,ex:0,ez:0,direct:false,pc:null,dc:null,rtt:-1,vuD:0,sigK:'',role:'',h:[],fautes:0}}
function retire(id){const p=J.get(id);if(!p)return;fermeDirect(p);J.delete(id);if(pilote===p)pilote=null}
/* une mesure du téléphone : numéro, pente (−1 à 1) vers sa droite et vers son haut, côté de l'image où se tient le joueur */
function mesure(p,s,dx,dy,k){if(!isFinite(s+dx+dy))return;if(s<=p.s&&s>p.s-300)return;p.s=s;p.dx=clamp(dx,-1.5,1.5);p.dy=clamp(dy,-1.5,1.5);if(k>=0&&k<=3)p.k=MUR?0:k|0;p.tEch=reel()}
function recoit(t,m,c){const seg=t.split('/'),genre=seg[seg.length-2];if(genre==='s')return signal(seg[seg.length-1],m,c);
  if(!m||typeof m.id!=='string'||m.id.length>12)return;let p=J.get(m.id);const T=reel();
  if(!p){if(J.size>=NMAX){plein=true;return}p=nouveau(m.id,nettoieNom(m.n),clamp(m.k|0,0,3));J.set(m.id,p);SONS.arrivee();if(ph==='attente'&&departA&&departA-TJ<10)departA=TJ+10;if(ph==='jeu'||ph==='annonce'){ordre.push(p);roles()}}
  p.vu=T;if(typeof m.n==='string')p.n=nettoieNom(m.n);if(!p.direct)mesure(p,+m.s,+m.x,+m.y,+m.k);else if(m.k>=0&&m.k<=3)p.k=MUR?0:m.k|0}
/* liaison directe : le téléphone propose, l'écran répond, puis les mesures arrivent sans passer par Internet */
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(id,m,c){const p=J.get(id);if(!p||!directPossible||!m||typeof m.sdp!=='string'||m.sdp.length>9000||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;const ouvert=()=>{if(p.dc===dc){p.direct=true;p.vuD=reel()}};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();
      dc.onclose=()=>{if(p.dc===dc)p.direct=false};dc.onmessage=e=>recoitDirect(p,String(e.data))});
    if(p.sigK!==m.k||!J.has(id)){o.pc.close();return}p.pc=o.pc;c.publish(SUJET+code+'/r/'+id,JSON.stringify({sdp:o.sdp,k:m.k}),{qos:0})}catch(e){}}
function recoitDirect(p,d){const T=reel();p.vuD=p.vu=T;if(d[0]==='q'){p.rtt=clamp(Math.round(Date.now()-(+d.slice(1))),0,999);return}const a=d.split(',');mesure(p,+a[0],+a[1],+a[2],+a[3])}
let derPing=0;
function pings(T){if(T-derPing<1)return;derPing=T;for(const p of J.values()){if(!p.direct||!p.dc)continue;if(T-p.vuD>2.5){p.direct=false;continue}try{if(p.rtt>=0)p.dc.send('r'+p.rtt);p.dc.send('p'+Date.now())}catch(e){}}}
function vite(p,txt){if(p.direct&&p.dc)try{p.dc.send(txt)}catch(e){}}
/* un événement pour tous les téléphones (vibration, couleur) : au plus vite en direct, et dans l'état diffusé pour les autres */
function evenement(k,qui){evt=[k,evt[1]+1,qui||''];for(const p of J.values())vite(p,'e'+k+','+evt[1]+','+(qui||''));diffuse(true)}

/* ---------- plateaux ---------- */
const hud=$('hud'),c=hud.getContext('2d');let W=0,H=0,u=0,geo=null;
function mesureEcran(){W=innerWidth;H=innerHeight;hud.width=W;hud.height=H;u=H/10;SCENE.taille(W,H);const p=SCENE.place(),d=LABY.taille(p.aw,p.ah);C=d.C;Rr=d.R;geo=SCENE.cadre(C,Rr)}
const x0Salle=()=>Math.max(2,Math.round(C*.34));
function nivSalle(){const x0=C>=7?x0Salle():0;return LABY.genere({C,R:Rr,x0,rang:0,plateau:0,trous:2,trappes:0,reperes:0,long:Math.max(6,Math.round((C-x0)*Rr*.32))})}
const nivPlateau=i=>LABY.genere({C,R:Rr,rang,plateau:i});
/* montre un plateau : le premier est posé, les suivants arrivent en retournant le plateau ; la bille tombe du ciel ensuite */
function montre(n,apres){niv=n;B.etat='absente';B.ri=0;if(noirOn)lumiere(true);for(const t of niv.trous)if(t.trappe){t.ouv=0;t.al=0}
  if(!SCENE.face){face=SCENE.pose(niv);retard={t:TJ+.4,f:()=>lache(niv.depart.x,niv.depart.z,apres)}}
  else{face=SCENE.retourne(niv,1.15);SONS.retourne(1.15);retard={t:TJ+1.3,f:()=>lache(niv.depart.x,niv.depart.z,apres)}}}
function lumiere(jour){noirOn=!jour;voile=1;SCENE.noir(jour?0:1);if(!jour)SONS.noir()}

/* ---------- déroulé ---------- */
const dureePlateau=()=>Math.round((35+niv.L*4.2)*RANGS[rang].tps*(REGLES[regle].lent?1.25:1));
function roles(){const A=ordre.filter(p=>J.has(p.id));A.forEach((p,i)=>{p.role=regle==='equipes'&&A.length>1?(i%2?'z':'x'):''})}
function phase(n){ph=n;t0=TJ;msg=null;
  if(n==='attente'){regle='ensemble';pilote=null;for(const p of J.values())p.role='';montre(nivSalle(),'roule');sansJoueur=0}
  if(n==='annonce'){regle=regles[pl];ordre=melangeL(humains());roles();pilote=null;rep=-1;chutes=0;montre(nivPlateau(pl),'pret');tReste=dureePlateau();tJeu=0}
  if(n==='jeu'){if(B.etat==='pret')B.etat='roule';SONS.bip(0);if(regle==='noir')lumiere(false);if(regle==='tour')suivant()}
  if(n==='reussi'){if(noirOn)lumiere(true);bonus=chutes===0&&billes<RANGS[rang].billes+2;if(bonus)billes++;evenement('but')}
  if(n==='fin'){const L=humains().filter(p=>p.fautes>0).sort((a,b)=>b.fautes-a.fautes);fautif=humains().length>1&&L.length&&(L.length===1||L[0].fautes>L[1].fautes)?L[0]:null;
    gage=resultat==='gagne'&&chutesTot===0?'':fautif?fautif.n+' '+GAGES[Math.random()*GAGES.length|0]:GAGES_TOUS[Math.random()*GAGES_TOUS.length|0];
    const sc={pl:resultat==='gagne'?NPL:pl,b:billes,t:Math.round(tPartie),r:rang},mieux=!record||sc.r>record.r||(sc.r===record.r&&(sc.pl>record.pl||(sc.pl===record.pl&&(sc.b>record.b||(sc.b===record.b&&sc.t<record.t)))));
    if(mieux&&(sc.pl>0)){record=sc;ls('bi_record',JSON.stringify(sc));resultat+='+'}
    if(resultat.startsWith('gagne')){SONS.gagne();confettis();regleRang(Math.min(3,rang+1),true)}else{SONS.perdu();if(pl<2)regleRang(Math.max(0,rang-1),true)}
    if(noirOn)lumiere(true);if(!resultat.startsWith('gagne'))B.etat='absente';evenement(resultat.startsWith('gagne')?'gagne':'perdu')}
  diffuse(true)}
let rangSuivant=null;function regleRang(r,plusTard){if(plusTard){rangSuivant=r;return}rang=r;rangSuivant=null;ls('bi_rang',r);$('niveau').textContent='Niveau : '+RANGS[rang].nom}
function partie(){if(rangSuivant!=null)regleRang(rangSuivant);const n=actifs().length,dispo=melangeL(Object.keys(REGLES).filter(k=>k!=='ensemble'&&(REGLES[k].min||1)<=Math.max(1,n)));
  regles=['ensemble',...dispo.slice(0,NPL-1)];while(regles.length<NPL)regles.push('ensemble');const f=PARAM.get('regle');if(f&&REGLES[f])regles=regles.map((r,i)=>i?f:r);
  billes=RANGS[rang].billes;pl=0;chutesTot=0;tPartie=0;resultat='';for(const p of J.values())p.fautes=0;phase('intro')}
function suivant(){const A=ordre.filter(p=>J.has(p.id)&&reel()-p.tEch<1.5);if(!A.length){pilote=null;return}const i=A.indexOf(pilote);pilote=A[(i+1)%A.length];tPil=TJ;SONS.tour();vite(pilote,'t');diffuse(true)}
const dAnnonce=()=>lecture(REGLES[regle].t+' '+REGLES[regle].s),dFin=()=>Math.max(24,lecture(gage)+8);

function tick(dt){TJ+=dt;const T=reel();pings(T);const A=actifs(),n=A.length;plein=J.size>=NMAX;
  for(const[id,p]of J)if(T-p.vu>(ph==='attente'?10:45))retire(id);
  if(retard&&TJ>=retard.t&&!SCENE.enRetournement()){const f=retard.f;retard=null;f()}
  if(ph==='attente'){if(n===0)departA=0;else{if(!departA)departA=TJ+(n>=2?25:40);if(n>=2&&departA-TJ>25)departA=TJ+25}if(departA&&TJ>=departA&&n>0)partie()}
  else{sansJoueur=n?0:sansJoueur+dt;if(sansJoueur>40&&!forceAuto){departA=0;phase('attente')}}
  if(ph==='intro'){if(TJ-t0>=6*[1,1.3,1.6][lect])phase('annonce')}
  else if(ph==='annonce'){const r=dAnnonce()-(TJ-t0);if(r<=3&&Math.ceil(r)!==derTic&&r>0){derTic=Math.ceil(r);SONS.bip(derTic)}if(r<=0)phase('jeu')}
  else if(ph==='jeu'){tPartie+=dt;if(B.etat==='roule'){tJeu+=dt;tReste-=dt;const s=Math.ceil(tReste);if(tReste<=10&&s!==derTic&&s>0){derTic=s;SONS.tic(s<=3)}
      if(tReste<=0){billes--;chutes++;chutesTot++;tReste=40;B.etat='evapore';B.t=TJ;dire('Trop tard !','Le sablier est vide : une bille de moins'+reste(),'#ff8a6a',5);evenement('chute')}
      if(regle==='tour'&&(TJ-tPil>=TPIL||!pilote||!A.includes(pilote)))suivant()}}
  else if(ph==='reussi'){if(TJ-t0>=5*[1,1.25,1.5][lect]){if(pl<NPL-1){pl++;phase('annonce')}else{resultat='gagne';phase('fin')}}}
  else if(ph==='fin'){if(TJ-t0>dFin()){departA=n?TJ+8:0;phase('attente')}}
  melange(dt,A);trappes(dt);physique(dt);animeBille(dt);if(voile>0)voile=Math.max(0,voile-dt*2.2);diffuse(false)}
const reste=()=>billes>1?' · il en reste '+billes:billes===1?' · c’est la dernière !':'';
function dire(txt,sous,col,d){msg={txt,sous,col,t:TJ,d:(d||5)*[1,1.3,1.6][lect]}}

/* ---------- pilotage : la part de chacun, puis la moyenne ---------- */
/* du téléphone (droite, haut) vers l'image, selon le côté où se tient le joueur : 0 en bas, 1 à droite, 2 en haut, 3 à gauche */
function versImage(p){const x=p.dx,y=p.dy;let a=p.k===0?[x,-y]:p.k===1?[-y,-x]:p.k===2?[-x,y]:[y,x];const l=Math.hypot(a[0],a[1]);if(l>1){a[0]/=l;a[1]/=l}return a}
function melange(dt,A){let x=0,z=0,nx=0,nz=0;const sens=regle==='miroir'&&(ph==='jeu'||ph==='annonce')?-1:1;auto=forceAuto||(ph==='attente'&&!A.length);
  for(const p of J.values()){const on=A.includes(p),a=on?versImage(p):[0,0];let ex=a[0]*sens,ez=a[1]*sens;
    if(regle==='tour'&&ph==='jeu'&&p!==pilote)ex=ez=0;if(p.role==='x')ez=0;if(p.role==='z')ex=0;p.ex=ex;p.ez=ez;p.h.push(ex,ez);if(p.h.length>90)p.h.splice(0,2);
    if(!on||(regle==='tour'&&ph==='jeu'&&p!==pilote))continue;if(p.role!=='z'){x+=ex;nx++}if(p.role!=='x'){z+=ez;nz++}}
  x=x/(nx||1)*GAIN;z=z/(nz||1)*GAIN;
  if(regle==='houle'&&ph==='jeu'){const t=TJ-t0;x+=.34*Math.sin(t*1.25)*Math.cos(t*.31+1);z+=.34*Math.sin(t*1.02+2)*Math.cos(t*.23)}
  if(auto&&B.etat==='roule')[x,z]=piloteAuto();
  if(SCENE.enRetournement())x=z=0;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}const f=Math.min(1,dt*24);inc[0]+=(x-inc[0])*f;inc[1]+=(z-inc[1])*f}
/* pilote automatique (démonstration quand la salle est vide, et bancs d'essai) : il suit le tracé gravé */
function piloteAuto(){const r=niv.route,n=r.length;let i=clamp(B.ri,1,n-1);while(i<n-1&&Math.hypot(r[i].x-B.x,r[i].z-B.z)<.28)i++;B.ri=i;
  /* devant une trappe qui clignote ou qui bâille, il attend */
  let stop=false;for(const t of niv.trous)if(t.trappe&&(t.al||t.ouv>0)){const dt=Math.hypot(t.x-B.x,t.z-B.z),dw=Math.hypot(t.x-r[i].x,t.z-r[i].z);if(dt>.55&&dt<1.45&&dw<dt)stop=true}
  const dx=r[i].x-B.x,dz=r[i].z-B.z,d=Math.hypot(dx,dz)||1,v=stop?0:Math.min(1.5,d*2.4+.25),ax=(dx/d*v-B.vx)*2.6,az=(dz/d*v-B.vz)*2.6;return[clamp(ax/niv.g,-1,1),clamp(az/niv.g,-1,1)]}

/* ---------- la bille ---------- */
function lache(x,z,apres,ri=1){B.x=x;B.z=z;B.vx=B.vz=0;B.y=3;B.etat='arrive';B.t=TJ;B.apres=apres;B.ech=1;B.son=false;B.ri=ri}
function impact(v){if(v<.3)return;const T=reel();if(T-derToc<.07)return;derToc=T;SONS.toc(v)}
function choc(px,pz,dmin){const dx=B.x-px,dz=B.z-pz,d=Math.hypot(dx,dz);if(d>=dmin||d<1e-6)return;const nx=dx/d,nz=dz/d;B.x=px+nx*dmin;B.z=pz+nz*dmin;const vn=B.vx*nx+B.vz*nz;if(vn<0){B.vx-=(1+REBOND)*vn*nx;B.vz-=(1+REBOND)*vn*nz;impact(-vn)}}
function physique(dt){if(B.etat!=='roule'){SONS.roule(0);return}const sav=regle==='savon'&&ph==='jeu',g=niv.g*(sav?1.75:1),fr=sav?.18:FREIN,mu=sav?.08:MU,dm=RB+WM/2,xa=(niv.x0||0)+dm,xb=niv.C-dm,za=dm,zb=niv.R-dm;let r=dt;
  while(r>1e-6){const h=Math.min(r,1/300);r-=h;let ax=g*inc[0],az=g*inc[1],y=RB;
    /* au bord d'un trou, la bille bascule vers le centre ; passé un certain point, elle tombe */
    for(const t of niv.trous){if(t.trappe&&t.ouv<.5)continue;const dx=t.x-B.x,dz=t.z-B.z,d=Math.hypot(dx,dz);if(d>=t.r)continue;const s=t.r-d;if(s>RB*.8||d<.02){tombe(t);return}const k=7*niv.g*s/Math.sqrt(RB*RB-s*s)/Math.max(d,.001);ax+=dx*k;az+=dz*k;y=Math.sqrt(RB*RB-s*s)}
    {const t=niv.but,dx=t.x-B.x,dz=t.z-B.z,d=Math.hypot(dx,dz),s=t.r-.04-d;if(s>0){if(s>RB*.55){auBut();return}const k=9*niv.g*s/Math.sqrt(RB*RB-s*s)/Math.max(d,.001);ax+=dx*k;az+=dz*k;y=Math.sqrt(RB*RB-s*s)}}
    B.vx+=ax*h;B.vz+=az*h;let sp=Math.hypot(B.vx,B.vz);if(sp>0){const f=Math.max(0,sp-mu*h)/sp*Math.exp(-fr*h);B.vx*=f;B.vz*=f;sp*=f}
    if(sp<.03&&Math.hypot(ax,az)<mu*1.05)B.vx=B.vz=0;
    const ox=B.x,oz=B.z;B.x+=B.vx*h;B.z+=B.vz*h;
    for(const m of niv.murs){const vx=m.x2-m.x1,vz=m.z2-m.z1,l2=vx*vx+vz*vz,q=clamp(((B.x-m.x1)*vx+(B.z-m.z1)*vz)/l2,0,1);choc(m.x1+vx*q,m.z1+vz*q,dm)}
    for(const p of niv.plots)choc(p.x,p.z,RB+RP);
    if(B.x<xa){B.x=xa;if(B.vx<0){impact(-B.vx);B.vx*=-REBOND}}if(B.x>xb){B.x=xb;if(B.vx>0){impact(B.vx);B.vx*=-REBOND}}if(B.z<za){B.z=za;if(B.vz<0){impact(-B.vz);B.vz*=-REBOND}}if(B.z>zb){B.z=zb;if(B.vz>0){impact(B.vz);B.vz*=-REBOND}}
    face.roule(B.x-ox,B.z-oz);B.y=y}
  SONS.roule(Math.hypot(B.vx,B.vz));
  /* repères : la bille repartira du dernier franchi */
  if(ph==='jeu')niv.reperes.forEach((p,i)=>{if(i>rep&&Math.hypot(p.x-B.x,p.z-B.z)<.36){rep=i;face.repere(i,true);SONS.repere();flotte(p.x,p.z,'Repère !');evenement('repere')}})}
/* qui a le plus poussé vers le trou pendant la dernière seconde ? */
function coupable(t){const A=actifs();if(A.length<2)return null;let ux=B.vx,uz=B.vz,l=Math.hypot(ux,uz);if(l<.3){ux=t.x-B.x;uz=t.z-B.z;l=Math.hypot(ux,uz)||1}ux/=l;uz/=l;let best=null,bs=0,som=0;
  for(const p of A){let s=0,n=0;for(let i=Math.max(0,p.h.length-80);i<p.h.length;i+=2){s+=p.h[i]*ux+p.h[i+1]*uz;n++}s/=n||1;som+=s;if(s>bs){bs=s;best=p}}
  return best&&bs>.2&&bs>(som-bs)/(A.length-1)+.12?best:null}
function tombe(t){B.etat='tombe';B.t=TJ;B.trou=t;B.y0=B.y;SONS.chute();SONS.roule(0);if(ph!=='jeu')return;billes--;chutes++;chutesTot++;
  const p=regle==='tour'?pilote:coupable(t);if(p)p.fautes++;dire(PLOUF[Math.random()*PLOUF.length|0],(p?(regle==='tour'?'Pilote : ':'Poussée fatale de ')+p.n:actifs().length>1?'Tous coupables !':'La bille a filé')+reste(),'#ff8a6a',5.5);evenement('chute',p?p.id:'')}
function auBut(){B.etat='but';B.t=TJ;SONS.but();SONS.roule(0);SCENE.etincelles(niv.but.x,niv.but.z);if(ph==='jeu')phase('reussi');else if(ph==='attente'||ph==='intro')flotte(niv.but.x,niv.but.z,'Bravo !')}
function repart(){if(ph==='jeu'&&billes<=0){resultat='perdu';phase('fin');return}const p=ph==='jeu'&&rep>=0?niv.reperes[rep]:niv.depart;lache(p.x,p.z,ph==='annonce'?'pret':'roule',ph==='jeu'&&rep>=0?niv.reperes[rep].i+1:1)}
function animeBille(dt){const a=TJ-B.t;
  if(B.etat==='arrive'){const q=a/.55;if(q<1)B.y=RB+3.2*(1-q)*(1-q);else{if(!B.son){B.son=true;SONS.lacher()}const q2=(a-.55)/.28;B.y=RB+.13*Math.sin(Math.min(1,q2)*Math.PI);if(q2>=1){B.y=RB;B.etat=B.apres;if(ph==='jeu'&&B.apres==='pret')B.etat='roule'}}}
  else if(B.etat==='tombe'){const t=B.trou,f=Math.min(1,dt*9);B.x+=(t.x-B.x)*f;B.z+=(t.z-B.z)*f;B.y=B.y0-9*a*a;if(a>1.7)repart()}
  else if(B.etat==='evapore'){B.ech=Math.max(0,1-a*3);if(a>1.5)repart()}
  else if(B.etat==='but'){const t=niv.but,f=Math.min(1,dt*8);B.x+=(t.x-B.x)*f;B.z+=(t.z-B.z)*f;B.y+=(RB-.114-B.y)*Math.min(1,dt*12);if((ph==='attente'||ph==='intro')&&a>2.2)lache(niv.depart.x,niv.depart.z,'roule')}
  if(!face||SCENE.suivant!==face&&SCENE.face!==face)return;
  const vis=B.etat!=='absente'&&!(B.etat==='tombe'&&B.y<-.45)&&!(B.etat==='evapore'&&B.ech<=0);face.pose(B.x,B.z,B.y,vis,B.etat==='evapore'?B.ech:1)}
/* trappes : fermées, puis un avertissement rouge, puis ouvertes deux secondes */
function trappes(dt){if(!niv||!face||SCENE.enRetournement())return;let k=0;const marche=ph==='jeu';
  for(const t of niv.trous){if(!t.trappe)continue;const per=t.trappe.per,f=marche?(tJeu+t.trappe.dec)%per:0,al=f>per-3.4&&f<per-2.2?(.5+.5*Math.sin(TJ*22)):0,cible=f>per-2.2&&f<per-.45?1:0,av=t.ouv;
    t.ouv=clamp(t.ouv+(cible?1:-1)*dt*5,0,1);if(al&&!t.al)SONS.alerte();if(cible&&av===0)SONS.trappe();t.al=al?1:0;face.trappe(k++,t.ouv,cible?0:al)}}

/* ---------- ce que l'écran dit aux téléphones ---------- */
let derDiff=0;
function diffuse(force){const T=reel();if(!force&&T-derDiff<.25)return;derDiff=T;const rg=REGLES[regle],
    t=ph==='attente'?(departA?departA-TJ:0):ph==='intro'?6*[1,1.3,1.6][lect]-(TJ-t0):ph==='annonce'?dAnnonce()-(TJ-t0):ph==='jeu'?tReste:ph==='reussi'?5*[1,1.25,1.5][lect]-(TJ-t0):dFin()-(TJ-t0),
    m={ph,t:Math.max(0,+t.toFixed(1)),n:J.size,plein,pl:pl+1,np:NPL,b:billes,rg:regle,rt:rg.t,rs:rg.tel,pil:pilote?pilote.id:'',ev:evt,res:resultat,gage:ph==='fin'?gage:'',fa:fautif?fautif.id:'',bo:bonus?1:0,
      j:humains().map(p=>[p.id,p.n,p.k,p.role?((p.role==='x')===(p.k===0||p.k===2)?'g':'a'):'',p.direct?1:0,p.fautes])};
  const s=JSON.stringify(m);for(const cl of clients)if(cl.connected)cl.publish(SUJET+code+'/e',s,{qos:0})}

/* ---------- relais : l'écran écoute sur tous les relais à la fois ---------- */
const clients=[];let qrUrl=null,qrCv=null;
function relais(){for(const cl of clients)try{cl.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/s/+'],recoit,(e)=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}

/* ---------- textes et repères dessinés par-dessus (2D) ---------- */
const toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
let icoB=null;const icos=new Map();function icone(z){z=Math.round(z);let i=icos.get(z);if(!i){if(icos.size>6)icos.clear();i=SCENE.icone(z);icos.set(z,i)}return i}
/* le dessin à gauche d'un bandeau : la bille du jeu, ou un émoji */
function embleme(e,cx,cy,z){if(e==='bille'){const i=icone(z*1.08);c.drawImage(i,cx-i.width/2,cy-i.height/2-z*.03)}else{c.font=`${z}px ${F2}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(e,cx,cy)}}
function texte(s,x,y,z,col,max,police=F2,poids=700,al='left'){c.font=`${poids} ${z}px ${police}`;c.textAlign=al;c.textBaseline='middle';c.fillStyle=col||'#fff';c.fillText(s,x,y,max)}
function coupe(txt,max,font){c.font=font;const L=[];let l='';for(const m of txt.split(' ')){const e=l?l+' '+m:m;if(c.measureText(e).width>max&&l){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
/* plaque d'ébène à liseré de laiton */
function plaque(x,y,w,h,r,o={}){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,o.h||'rgba(44,28,18,.96)');g.addColorStop(1,o.b||'rgba(20,12,7,.96)');c.fillStyle=g;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  c.strokeStyle=o.bord||OR;c.lineWidth=Math.max(2,u*.032);c.stroke();c.strokeStyle='rgba(255,226,160,.22)';c.lineWidth=Math.max(1,u*.01);c.beginPath();c.roundRect(x+u*.07,y+u*.07,w-u*.14,h-u*.14,Math.max(2,r-u*.05));c.stroke()}
function sablier(cx,cy,r,prog,sec,col){c.lineWidth=r*.24;c.strokeStyle='rgba(255,255,255,.14)';c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke();c.strokeStyle=col||OR;c.lineCap='round';c.beginPath();c.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+TAU*clamp(prog,0.001,1));c.stroke();c.lineCap='butt';
  texte(String(sec),cx,cy+r*.06,r*(String(sec).length>2?.62:.86),'#fff',r*1.5,F1,400,'center')}
function reserve(xd,cy,z){if(!icoB||icoB.width!==Math.round(z))icoB=SCENE.icone(Math.round(z));const n=Math.max(billes,0),tot=Math.max(n,RANGS[rang].billes),pas=z*1.12;for(let i=0;i<tot;i++){const x=xd-(tot-i)*pas;if(i<n)c.drawImage(icoB,x,cy-z/2);else{c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=z*.08;c.beginPath();c.arc(x+z/2,cy,z*.4,0,TAU);c.stroke()}}return tot*pas}
/* le fronton : bandeau du haut, toujours affiché pendant le jeu (étiquette, titre, une ligne d'explication, billes, sablier) */
function fronton(o){const m=u*.1,x=m,y=m,w=W-2*m,h=yH-u*.46-m,col=o.c||OR;plaque(x,y,w,h,u*.16,o.fond);let xg=x+u*.3,xd=x+w-u*.3;
  if(o.prog!=null){const r=h*.34;sablier(xd-r,y+h/2,r,o.prog,o.sec,col);xd-=2*r+u*.3}
  if(o.billes){const z=Math.min(u*.36,h*.36);xd-=reserve(xd,y+h*.5,z)+u*.2}
  if(o.emo){embleme(o.emo,xg+h*.34,y+h*.54,h*.56);xg+=h*.82}
  const tw=xd-xg;let L=o.sous?coupe(o.sous,tw,`700 ${h*.2}px ${F2}`):[];
  if(L.length>1||!o.etq){L=L.slice(0,2);const deux=L.length>1;texte(o.txt,xg,y+h*(deux?.25:.36),h*(deux?.3:.36),'#fff',tw,F1,400);L.forEach((l,i)=>texte(l,xg,y+h*(deux?.56:.74)+i*h*.235,h*.2,CREME,tw))}
  else{texte(o.etq.toUpperCase(),xg,y+h*.19,h*.15,col,tw,F2,700);texte(o.txt,xg,y+h*.5,h*.34,'#fff',tw,F1,400);if(L[0])texte(L[0],xg,y+h*.82,h*.2,CREME,tw)}}
/* le grand panneau des annonces : il descend sur le haut du plateau le temps de lire la règle */
function panneau(o){const m=u*.1,x=m,y=m,w=W-2*m,h=u*2.55,col=o.c||OR;plaque(x,y,w,h,u*.2,o.fond);let xg=x+u*.4,xd=x+w-u*.4;
  if(o.prog!=null){const r=u*.5;sablier(xd-r,y+h/2,r,o.prog,o.sec,col);xd-=2*r+u*.4}
  if(o.emo){embleme(o.emo,xg+u*.65,y+h*.53,u*1.05);xg+=u*1.55}
  const tw=xd-xg,zs=u*.3,L=coupe(o.sous||'',tw,`700 ${zs}px ${F2}`).slice(0,3),ht=u*.3+u*.62+L.length*zs*1.22,y1=y+(h-ht)/2;
  texte((o.etq||'').toUpperCase(),xg,y1+u*.13,u*.2,col,tw,F2,700);texte(o.txt,xg,y1+u*.58,u*.5,'#fff',tw,F1,400);L.forEach((l,i)=>texte(l,xg,y1+u*1.1+i*zs*1.22,zs,CREME,tw))}
/* rappel court en bas, retourné pour ceux d'en face */
function bas(s,col){const y=yB+u*.46,h=H-y-u*.06;c.save();c.translate(W/2,y+h/2);if(!MUR)c.rotate(Math.PI);c.fillStyle='rgba(24,14,8,.9)';c.beginPath();c.roundRect(-W/2+u*.1,-h/2,W-u*.2,h,h*.35);c.fill();texte(s,0,h*.03,h*.56,col||CREME,W-u*.8,F2,700,'center');c.restore()}
let yH=0,yB=0,xG=0,xD=0;
function reperesEcran(){yH=(5+geo.cz-geo.oz-geo.lev)*u;yB=(5+geo.cz+geo.oz+geo.lev)*u;xG=W/2-(geo.ox+geo.lev)*u;xD=W/2+(geo.ox+geo.lev)*u}
/* double flèche dorée : la seule commande du joueur quand elles sont coupées en deux (de côté, ou d'avant en arrière, vu de sa place) */
function fleche2(x,y,l,vert){c.save();c.translate(x,y);if(vert)c.rotate(Math.PI/2);c.strokeStyle=c.fillStyle='#f2c14e';c.lineWidth=l*.3;c.lineCap='butt';c.beginPath();c.moveTo(-l*.55,0);c.lineTo(l*.55,0);c.stroke();
  for(const s of[-1,1]){c.beginPath();c.moveTo(s*l,0);c.lineTo(s*l*.42,-l*.5);c.lineTo(s*l*.42,l*.5);c.closePath();c.fill()}c.restore()}
/* les prénoms, rangés sur le côté du cadre où chacun se tient et tournés vers lui ; la pastille montre où il pousse */
function etiquettes(masqueHaut){const T=reel(),zb=u*.25,hp=u*.38;
  for(let k=0;k<4;k++){const L=humains().filter(p=>p.k===k).sort((a,b)=>a.arr-b.arr);if(!L.length||(k===2&&masqueHaut))continue;const vert=k===1||k===3,long=vert?yB-yH:xD-xG,pas=long/L.length,z=Math.min(zb,pas*.2);
    L.forEach((p,i)=>{const s=(i+.5)*pas,cx=k===3?xG-u*.23:k===1?xD+u*.23:xG+s,cy=k===2?yH-u*.23:k===0?yB+u*.23:yH+s,rot=[0,-Math.PI/2,Math.PI,Math.PI/2][k],on=T-p.tEch<1.5,pil=regle==='tour'&&ph==='jeu'&&p===pilote,eteint=regle==='tour'&&ph==='jeu'&&!pil;
      c.font=`700 ${z}px ${F2}`;const h=Math.min(hp,z*1.5),tw=Math.min(pas-hp*1.9-(p.role?h*.7:0),c.measureText(p.n).width),w=tw+hp*1.55+(p.role?h*.7:0);
      c.save();c.translate(cx,cy);c.rotate(rot);c.globalAlpha=on?(eteint?.55:1):.35;c.fillStyle=pil?'#f2c14e':'rgba(24,14,8,.92)';c.beginPath();c.roundRect(-w/2,-h/2,w,h,h/2);c.fill();c.strokeStyle=pil?'#fff':COTES[k][1];c.lineWidth=Math.max(1.5,u*.022);c.stroke();
      c.textAlign='left';c.textBaseline='middle';c.fillStyle=pil?'#1c1208':'#fff';c.fillText(p.n,-w/2+h*1.12,h*.05,tw);
      if(p.role)fleche2(w/2-h*.62,0,h*.34,(p.role==='x')!==(k===0||k===2))
      else{c.fillStyle=p.direct?'#4be06a':'#ff9a2a';c.beginPath();c.arc(w/2-h*.28,0,h*.09,0,TAU);c.fill()}
      c.restore();
      /* le niveau à bulle du joueur, dessiné dans le sens de l'image : la bulle part du côté où il pousse */
      const d=w/2-h*.62,bx=cx+[-d,0,d,0][k],by=cy+[0,d,0,-d][k],r=h*.36;c.globalAlpha=on?1:.35;c.fillStyle='#0e2a1c';c.beginPath();c.arc(bx,by,r,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=1;c.stroke();
      c.fillStyle=pil?'#fff':eteint?'#888':'#9df0b8';c.beginPath();c.arc(bx+clamp(p.ex,-1,1)*r*.62,by+clamp(p.ez,-1,1)*r*.62,r*.42,0,TAU);c.fill();c.globalAlpha=1})}}
/* le signe de chaque bord, le même que sur le bouton du téléphone : rond, losange, triangle, étoile */
function signe(k,x,y,r,rot){c.save();c.translate(x,y);c.rotate(rot);c.beginPath();if(k===0)c.arc(0,0,r*.82,0,TAU);else if(k===1){c.moveTo(0,-r);c.lineTo(r,0);c.lineTo(0,r);c.lineTo(-r,0)}else if(k===2){c.moveTo(0,-r);c.lineTo(r*.95,r*.72);c.lineTo(-r*.95,r*.72)}else for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.46:r*1.08;c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}
  c.closePath();c.fillStyle='rgba(255,255,255,.95)';c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=r*.5;c.fill();c.restore()}
function signes(){if(MUR)return;const d=u*.11,r=u*.075;for(const f of[.1,.37,.63,.9]){const x=xG+(xD-xG)*f,y=yH+(yB-yH)*f;signe(0,x,yB-d,r,0);signe(2,x,yH+d,r,Math.PI);signe(1,xD-d,y,r,-Math.PI/2);signe(3,xG+d,y,r,Math.PI/2)}}
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=PARAM.get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const l=lienManette();if(l===qrUrl&&qrCv)return qrCv;qrUrl=l;const q=qrcode(0,'M');q.addData(l);q.make();const n=q.getModuleCount(),k=8,m=4;qrCv=toile((n+2*m)*k,(n+2*m)*k,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);x.fillStyle='#111';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k)});return qrCv}
/* le QR code, posé sur le tapis de feutre du plateau d'attente (ou au milieu si l'image est trop étroite) */
function carteQR(yMin){let a,b;if(niv.x0){a=SCENE.repos(.3,.3);b=SCENE.repos(niv.x0-WM/2-.3,Rr-.3)}else{a=[W*.3,yH+u*.6];b=[W*.7,yB-u*.6]}a[1]=Math.max(a[1],yMin);const w=b[0]-a[0],h=b[1]-a[1],zt=Math.min(u*.3,w*.085),son=!SONS.actif,pied=zt*(son?4.3:3.6),qs=Math.min(w,h-pied),cx=(a[0]+b[0])/2,y=a[1]+(h-qs-pied)/2;
  if(!niv.x0)plaque(a[0]-u*.2,a[1]-u*.2,w+u*.4,h+u*.4,u*.2,{h:'rgba(29,82,54,.97)',b:'rgba(20,60,40,.97)'});
  texte('Scannez pour jouer',cx,y+zt*.75,zt,'#fff',w,F1,400,'center');c.fillStyle='#fff';c.beginPath();c.roundRect(cx-qs/2,y+zt*1.6,qs,qs,qs*.04);c.fill();c.imageSmoothingEnabled=false;c.drawImage(qr(),cx-qs/2+qs*.02,y+zt*1.6+qs*.02,qs*.96,qs*.96);c.imageSmoothingEnabled=true;
  texte('Salle '+code+(relaisOk<0?' · connexion…':' · sans compte ni application'),cx,y+zt*1.6+qs+zt*1.05,zt*.62,CREME,w,F2,700,'center');
  if(son)texte('Son coupé : cliquez sur « Plein écran et son »',cx,y+zt*1.6+qs+zt*1.9,zt*.52,OR,w,F2,700,'center')}
const fx=[];function flotte(x,z,txt){fx.push({x,z,txt,t:TJ})}
function flottants(){for(let i=fx.length-1;i>=0;i--){const f=fx[i],a=TJ-f.t;if(a>1.8){fx.splice(i,1);continue}const[sx,sy]=face.ecr(f.x,f.z,.3),z=u*.26;c.globalAlpha=clamp((1.8-a)*2.5,0,1);c.font=`400 ${z}px ${F1}`;const w=c.measureText(f.txt).width+z*1.2;
    c.fillStyle='rgba(24,14,8,.9)';c.beginPath();c.roundRect(sx-w/2,sy-u*.55-a*u*.25-z*.8,w,z*1.6,z*.8);c.fill();texte(f.txt,sx,sy-u*.55-a*u*.25+z*.04,z,OR,w,F1,400,'center');c.globalAlpha=1}}
let conf=[];function confettis(){const cols=['#f2c14e','#e0382e','#2f78ea','#2fae55','#ffffff','#e8b85a'];conf=[...Array(170)].map(()=>({x:Math.random()*W,y:-Math.random()*H*.8,v:u*rnd(1.6,3.6),r:Math.random()*6,w:rnd(.6,1.1),c:cols[Math.random()*cols.length|0]}))}
const fmt=s=>Math.floor(s/60)+' min '+String(Math.round(s)%60).padStart(2,'0');
const txtRecord=()=>record?'Record de la maison (niveau '+RANGS[record.r].nom+') : '+(record.pl>=NPL?'les cinq plateaux en '+fmt(record.t)+', '+record.b+' bille'+(record.b>1?'s':'')+' en réserve':record.pl+' plateau'+(record.pl>1?'x':'')+' sur cinq'):'';

function dessine(dt){c.clearRect(0,0,W,H);const a=TJ-t0,n=J.size,rg=REGLES[regle],tourne=SCENE.enRetournement();if(ph==='attente'||ph==='intro'||ph==='annonce')signes();
  if(ph==='attente'){const t=departA?Math.max(0,Math.ceil(departA-TJ)):0,vide=n===0;etiquettes(vide);
    if(vide){panneau({etq:'Jeu d’équipe avec les téléphones · 1 à 12 joueurs',emo:'bille',txt:'La bille géante',sous:'Scannez le QR code : votre téléphone, tenu à plat, fait pencher le plateau. Tous ensemble, menez la bille jusqu’à la coupelle de laiton, sans tomber dans les trous !'});carteQR(u*2.85);bas('Scannez le QR code avec votre téléphone')}
    else{fronton({emo:'bille',txt:'La bille géante · entraînez-vous !',sous:MUR?'Téléphone à plat dans la main, le haut tourné vers l’écran : penchez, le plateau suit. Penchez vers l’avant, la bille monte.':'Téléphone à plat, le haut tourné vers l’image : penchez, le plateau suit. Dites à votre téléphone de quel côté de l’image vous êtes : chaque bord a sa couleur.',prog:t/25,sec:t});carteQR(0);bas(plein?'Salle pleine : douze joueurs !':'Départ dans '+t+' s · '+n+' joueur'+(n>1?'s':''))}
    }
  else if(ph==='intro'){const D=6*[1,1.3,1.6][lect];etiquettes(true);panneau({etq:'Cinq plateaux · '+RANGS[rang].billes+' billes pour toute l’équipe · niveau '+RANGS[rang].nom,emo:'bille',txt:MUR?'Tous face à l’écran !':'Tous autour de l’image !',sous:'Téléphone à plat dans la main, le haut tourné vers '+(MUR?'l’écran':'l’image')+'. Le plateau suit la moyenne de vos téléphones : menez la bille jusqu’à la coupelle, sans tomber dans les trous.',prog:1-a/D,sec:Math.ceil(D-a)});bas(MUR?'Téléphone à plat, le haut tourné vers l’écran':'Téléphone à plat, le haut tourné vers l’image')}
  else if(ph==='annonce'){const D=dAnnonce(),r=D-a;etiquettes(r>3);
    if(r>3)panneau({etq:'Plateau '+(pl+1)+' sur '+NPL+(pl===NPL-1?' · le dernier !':''),emo:rg.e,txt:rg.t,sous:rg.s,prog:1-a/D,sec:Math.ceil(r)});
    else{fronton({etq:'Plateau '+(pl+1)+' sur '+NPL,emo:rg.e,txt:rg.t,sous:rg.c,billes:1});const[sx,sy]=[W/2,(yH+yB)/2],z=u*1.5,q=r-Math.floor(r);c.globalAlpha=.9;c.fillStyle='rgba(24,14,8,.82)';c.beginPath();c.arc(sx,sy,z*.75,0,TAU);c.fill();c.strokeStyle=OR;c.lineWidth=u*.05;c.stroke();c.globalAlpha=1;texte(String(Math.max(1,Math.ceil(r))),sx,sy+z*.05,z*(.8+.25*q),'#fff',z*1.4,F1,400,'center')}
    bas(rg.c+' · départ dans '+Math.max(0,Math.ceil(r))+' s')}
  else if(ph==='jeu'){etiquettes(false);const D=dureePlateau(),m=msg&&TJ-msg.t<msg.d?msg:null,presse=tReste<=10,col=presse?'#ff8a6a':OR;
    if(m)fronton({etq:'Plateau '+(pl+1)+' sur '+NPL+' · '+rg.t,emo:'💥',txt:m.txt,sous:m.sous,billes:1,prog:tReste/D,sec:Math.max(0,Math.ceil(tReste)),c:m.col,fond:{h:'rgba(86,26,14,.96)',b:'rgba(46,12,6,.96)',bord:m.col}});
    else fronton({etq:'Plateau '+(pl+1)+' sur '+NPL,emo:rg.e,txt:regle==='tour'&&pilote?'Pilote : '+pilote.n+' · '+Math.max(1,Math.ceil(TPIL-(TJ-tPil)))+' s':rg.t,sous:rg.c,billes:1,prog:tReste/D,sec:Math.max(0,Math.ceil(tReste)),c:col});
    bas(m?m.txt+' '+m.sous:rg.c+' · '+Math.max(0,Math.ceil(tReste))+' s',m?m.col:null);if(!tourne)flottants()}
  else if(ph==='reussi'){etiquettes(false);const D=5*[1,1.25,1.5][lect];fronton({etq:'Plateau '+(pl+1)+' sur '+NPL+' · '+rg.t,emo:'⭐',txt:pl===NPL-1?'Dans la coupelle !':'Plateau réussi !',sous:(bonus?'Sans une seule chute : une bille de plus en réserve ! ':chutes+' chute'+(chutes>1?'s':'')+' sur ce plateau. ')+(pl<NPL-1?'Le plateau se retourne…':''),billes:1,prog:1-a/D,sec:Math.ceil(D-a),c:'#8fe0a0',fond:{h:'rgba(22,64,36,.96)',b:'rgba(10,36,20,.96)',bord:'#8fe0a0'}});bas(pl<NPL-1?'Bravo ! Plateau suivant dans '+Math.ceil(D-a)+' s':'Bravo à tous !','#b6f0c0')}
  else if(ph==='fin'){etiquettes(true);const D=dFin(),g=resultat.startsWith('gagne'),rec=resultat.endsWith('+');
    for(const q of conf){q.y+=q.v*dt;q.r+=dt*7;c.save();c.translate(q.x+Math.sin(q.r)*u*.08,q.y%(H+30));c.rotate(q.r);c.scale(Math.abs(Math.cos(q.r))*q.w+.1,q.w);c.fillStyle=q.c;c.fillRect(-u*.07,-u*.04,u*.14,u*.08);c.restore()}
    panneau(g?{etq:'Niveau '+RANGS[rang].nom+' · '+fmt(tPartie)+' · '+billes+' bille'+(billes>1?'s':'')+' en réserve'+(rec?' · nouveau record !':''),emo:'🏆',txt:'Les cinq plateaux sont vaincus !',sous:(gage?'Gage du plus maladroit : '+gage:'Pas une seule chute : équipe parfaite, aucun gage !')+(rangSuivant!=null&&rangSuivant!==rang?' Prochaine partie : niveau '+RANGS[rangSuivant].nom+'.':''),prog:1-a/D,sec:Math.ceil(D-a),c:'#8fe0a0',fond:{h:'rgba(22,64,36,.97)',b:'rgba(10,36,20,.97)',bord:'#8fe0a0'}}
      :{etq:'Plus de bille · '+pl+' plateau'+(pl>1?'x':'')+' réussi'+(pl>1?'s':'')+' sur '+NPL+(rec?' · nouveau record !':''),emo:'🕳️',txt:'Perdu au plateau '+(pl+1)+' !',sous:(fautif?'Gage du plus maladroit : ':'Gage : ')+gage,prog:1-a/D,sec:Math.ceil(D-a),c:'#ff8a6a',fond:{h:'rgba(86,26,14,.97)',b:'rgba(46,12,6,.97)',bord:'#ff8a6a'}});
    bas((g?'Bravo à tous !':'On retente ?')+' Nouvelle partie dans '+Math.max(0,Math.ceil(D-a))+' s',g?'#b6f0c0':null)}
  if(voile>0){c.fillStyle=`rgba(0,0,0,${Math.min(1,voile*1.4)})`;c.fillRect(0,0,W,H)}}

/* ---------- boucle ---------- */
let tp=reel();
let peine=0,fin=1;
function boucle(){const T=reel(),brut=T-tp,dt=Math.min(.05,brut);tp=T;
  /* moins de trente images par seconde pendant trois secondes : on allège le rendu, la réactivité passe avant la finesse */
  if(brut>.03&&brut<.5)peine+=brut;else peine=Math.max(0,peine-brut*2);if(peine>3&&fin>.56&&!PARAM.has('net')){fin=Math.max(.55,fin*.8);SCENE.finesse(fin);peine=0}
  tick(dt);SCENE.incline(SCENE.enRetournement()?0:inc[0],SCENE.enRetournement()?0:inc[1]);SCENE.anime(dt);SCENE.rendu();dessine(dt);
  if(ph==='jeu'||ph==='annonce')SONS.musique(TJ,pl+rang*5,noirOn?76:ph==='jeu'&&tReste<15?132:104,noirOn);requestAnimationFrame(boucle)}

/* ---------- boutons ---------- */
let bouge=reel();addEventListener('mousemove',()=>{bouge=reel();document.body.classList.remove('calme')});setInterval(()=>{if(reel()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SONS.init();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('nouveau').onclick=()=>{code=gen();ls('bi_code',code);for(const id of[...J.keys()])retire(id);departA=0;phase('attente');relais()};
$('niveau').onclick=()=>{regleRang((rang+1)%4);if(ph==='attente')diffuse(true)};$('niveau').textContent='Niveau : '+RANGS[rang].nom;
const LECT=['normal','long','très long'];$('lecture').onclick=()=>{lect=(lect+1)%3;ls('bi_lect',lect);$('lecture').textContent='Textes : '+LECT[lect]};$('lecture').textContent='Textes : '+LECT[lect];
/* l'image change de forme (plein écran, fenêtre) : on refait le coffret et le plateau en cours */
let tRedim=0;addEventListener('resize',()=>{clearTimeout(tRedim);tRedim=setTimeout(()=>{if(innerWidth===W&&innerHeight===H)return;mesureEcran();reperesEcran();const f=SCENE.face;if(ph==='attente'){niv=nivSalle()}else if(ph==='annonce'||ph==='jeu'||ph==='reussi'){niv=nivPlateau(pl);rep=-1}else niv=nivSalle();
  face=SCENE.pose(niv);if(ph==='reussi'){B.x=niv.but.x;B.z=niv.but.z}else if(ph!=='fin')lache(niv.depart.x,niv.depart.z,ph==='annonce'?'pret':'roule')},250)});

/* ---------- départ ---------- */
SCENE.init($('gl'));mesureEcran();reperesEcran();relais();
const pret=()=>{phase('attente');requestAnimationFrame(boucle);window.__pret=true};
if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('400 20px "Alfa Slab One"'),document.fonts.load('700 20px "Zilla Slab"')]).then(pret,pret);else pret();
GEOGAME.salon({ph:()=>ph,n:()=>actifs().length,passe:'intro annonce reussi fin',lance(){departA=TJ},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,B,phase,partie,tick,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},get niv(){return niv},get pl(){return pl},set pl(v){pl=v},get billes(){return billes},set billes(v){billes=v},get regle(){return regle},get regles(){return regles},set regles(v){regles=v},
  get inc(){return inc},get pilote(){return pilote},get rang(){return rang},get tReste(){return tReste},set tReste(v){tReste=v},get resultat(){return resultat},get rAnnonce(){return dAnnonce()-(TJ-t0)},set auto(v){forceAuto=v},avance(s){t0-=s;if(departA)departA-=s},
  /* pour les bancs : fait tourner le jeu n pas sans dessiner */
  tourne(n,dt){for(let i=0;i<n;i++){tick(dt);SCENE.anime(dt)}}};
}
