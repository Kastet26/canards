/* Le casse du siècle : déroulement, surveillances, statues à imiter, textes, musique, réglages.
   Le jeu ne voit pas les joueurs. Tout est minuté : briefing → aller → le trésor est pris → retour → le gardien allume.
   Règle unique : dans l'ombre on avance, dans la lumière on fait la statue. Qui bouge dans la lumière repart de son mur.
   Textes : grand panneau en haut pour lire, bandeau fin pendant l'action, rappel retourné en bas. */
'use strict';
/* ---------- réglages ---------- */
const CFG={duree:5,diff:'normal',sens:'auto',forme:'e',gage:1,lect:1,deux:1,musique:1,bruit:1};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('casse_reg')||'{}'))}catch(e){}
const REGL=[
  ['duree','Partie',[[3,'Courte : 3 salles'],[5,'Grand casse : 5 salles']]],
  ['diff','Difficulté',[['doux','Facile'],['normal','Normale'],['corse','Corsée']]],
  ['sens','Sens de la traversée',[['auto','Automatique'],['h','De gauche à droite'],['v','De bas en haut']]],
  ['forme','Forme de l’image au sol',[['e','Comme l’écran'],['c','Carrée']]],
  ['gage','Gage à la fin',[[1,'Oui'],[0,'Non']]],
  ['lect','Temps de lecture',[[1,'Normal'],[1.4,'Long'],[1.8,'Très long']]],
  ['deux','Rappel en bas, retourné',[[1,'Oui'],[0,'Non']]],
  ['musique','Musique du jeu',[[1,'Oui'],[0,'Non']]],
  ['bruit','Bruitages',[[1,'Oui'],[0,'Non']]]];
const DIFF={doux:{t:32,v:.8},normal:{t:26,v:1},corse:{t:21,v:1.22}};

/* ---------- les statues à imiter ----------
   Une pose = dix angles en degrés, vus de face : bras gauche (épaule, coude), bras droit, jambe gauche (hanche, genou), jambe droite, buste, tête. */
const POSE=(la,le,ra,re,ll,lk,rl,rk,t=0,h=0)=>[la,le,ra,re,ll,lk,rl,rk,t,h];
const POSES=[
 {n:'Le Penseur',de:'du Penseur',x:'Une main sous le menton, l’air très inspiré.',p:POSE(20,-100,25,150,8,0,14,-10,10,16)},
 {n:'Le Discobole',de:'du Discobole',x:'Penché, un bras en arrière, prêt à lancer le disque.',p:POSE(125,10,-10,-25,30,-45,20,-50,26,-6)},
 {n:'La Liberté',de:'de la Liberté',x:'Un bras bien haut pour la flamme, l’autre tient le livre.',p:POSE(30,-95,172,4,3,0,3,0,0,0)},
 {n:'L’Égyptien',de:'de l’Égyptien',x:'De profil : une main vers le haut, l’autre vers le bas.',p:POSE(90,90,90,-90,16,0,16,0,0,0)},
 {n:'Hercule',de:'d’Hercule',x:'Montre tes biceps, comme le plus fort des héros.',p:POSE(95,85,95,85,16,0,16,0,0,0)},
 {n:'La Vénus sans bras',de:'de la Vénus',x:'Elle n’a plus de bras : cache les tiens dans ton dos !',p:POSE(0,0,0,0,2,0,14,-14,-7,9),sansBras:1},
 {n:'Cupidon',de:'de Cupidon',x:'Sur un pied, tu tires à l’arc.',p:POSE(90,0,95,150,0,0,50,-110,0,-8)},
 {n:'La Ballerine',de:'de la Ballerine',x:'Les bras en couronne et un pied pointé.',p:POSE(150,45,150,45,2,0,45,0,-4,6)},
 {n:'Le Cri',de:'du Cri',x:'Les mains sur les joues, la bouche grande ouverte… sans crier !',p:POSE(35,148,35,148,6,0,6,0,0,0)},
 {n:'Napoléon',de:'de Napoléon',x:'Une main dans le gilet, le menton haut.',p:POSE(12,-30,30,-118,4,0,4,0,0,-6)},
 {n:'Atlas',de:'d’Atlas',x:'Tu portes le monde sur tes épaules, les genoux pliés.',p:POSE(120,62,120,62,34,-34,34,-34,0,12)},
 {n:'La Victoire',de:'de la Victoire',x:'Les bras en arrière comme des ailes, un pied devant.',p:POSE(118,-30,118,-30,0,0,26,-12,-6,-8)}];
const RAD=Math.PI/180,rr=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)};
/* mannequin de marbre, même articulation que celui des jeux de soirée */
function mannequin(x,cx,sol,h,v,o={}){const[c1,c2,c3]=['#ffffff','#d3d8e2','#77819a'],t=v[8]*RAD,th=(v[8]+v[9])*RAD,TR=.3,U=.165,F=.165,C=.245,S=.245,SE=.108,HA=.062,
  rot=(a,b,q=t)=>[a*Math.cos(q)-b*Math.sin(q),a*Math.sin(q)+b*Math.cos(q)],M={};let plus=0;
  for(const s of[-1,1]){const i=s<0?0:2,a=v[i]*RAD,e=(v[i]+v[i+1])*RAD,ep=rot(SE*s,-TR),d1=rot(s*Math.sin(a),Math.cos(a)),d2=rot(s*Math.sin(e),Math.cos(e)),co=[ep[0]+d1[0]*U,ep[1]+d1[1]*U],ma=[co[0]+d2[0]*F,co[1]+d2[1]*F],
      l=v[i+4]*RAD,k=(v[i+4]+v[i+5])*RAD,ha=[HA*s,0],ge=[ha[0]+s*Math.sin(l)*C,Math.cos(l)*C],pi=[ge[0]+s*Math.sin(k)*S,ge[1]+Math.cos(k)*S];
    M[s]={ep,co,ma,mn:[ma[0]+d2[0]*.035,ma[1]+d2[1]*.035],ha,ge,pi};plus=Math.max(plus,pi[1])}
  const oy=sol-(plus+.035)*h,Q=q=>[cx+q[0]*h,oy+q[1]*h];
  const seg=(A,B,w)=>{const a=Q(A),b=Q(B),e=w*h;x.lineCap='round';x.strokeStyle=c3;x.lineWidth=e*1.16;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();x.strokeStyle=c2;x.lineWidth=e;x.stroke();
    x.strokeStyle=c1;x.lineWidth=e*.42;x.beginPath();x.moveTo(a[0]-e*.17,a[1]-e*.17);x.lineTo(b[0]-e*.17,b[1]-e*.17);x.stroke()};
  const boule=(A,r)=>{const a=Q(A),e=r*h,gr=x.createRadialGradient(a[0]-e*.35,a[1]-e*.4,e*.1,a[0],a[1],e);gr.addColorStop(0,c1);gr.addColorStop(.6,c2);gr.addColorStop(1,c3);x.fillStyle=gr;x.beginPath();x.arc(a[0],a[1],e,0,TAU);x.fill()};
  x.save();
  for(const s of[-1,1]){const q=M[s];seg(q.ha,q.ge,.082);seg(q.ge,q.pi,.066);boule(q.ge,.046);const p=Q(q.pi);x.fillStyle=c3;x.beginPath();x.ellipse(p[0]+s*h*.022,p[1]+h*.012,h*.058,h*.03,s*.12,0,TAU);x.fill();x.fillStyle=c2;x.beginPath();x.ellipse(p[0]+s*h*.022,p[1]+h*.006,h*.05,h*.022,s*.12,0,TAU);x.fill()}
  const poly=L=>{x.beginPath();L.forEach((q,i)=>{const p=Q(q);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.closePath();const a=Q(L[0]),b=Q(L[1]),gr=x.createLinearGradient(a[0],a[1],b[0],b[1]);gr.addColorStop(0,c1);gr.addColorStop(1,c2);x.fillStyle=gr;x.lineJoin='round';x.strokeStyle=c3;x.lineWidth=h*.012;x.fill();x.stroke()};
  poly([rot(-.078,-.085),rot(.078,-.085),[.085,.02],[-.085,.02]]);boule(rot(0,-.1),.062);
  poly([rot(-SE-.012,-TR+.005),rot(SE+.012,-TR+.005),rot(.07,-.125),rot(-.07,-.125)]);
  const cou=rot(0,-TR),tete=[cou[0]+Math.sin(th)*.125,cou[1]-Math.cos(th)*.125];seg(cou,[cou[0]+Math.sin(th)*.05,cou[1]-Math.cos(th)*.05],.05);
  const pt=Q(tete);x.save();x.translate(pt[0],pt[1]);x.rotate(th);const gr=x.createRadialGradient(-h*.025,-h*.03,h*.01,0,0,h*.085);gr.addColorStop(0,c1);gr.addColorStop(.65,c2);gr.addColorStop(1,c3);x.fillStyle=gr;x.beginPath();x.ellipse(0,0,h*.064,h*.082,0,0,TAU);x.fill();x.restore();
  for(const s of[-1,1]){const q=M[s];boule(q.ep,.05);if(o.sansBras){boule([q.ep[0]+s*.012,q.ep[1]+.03],.04);continue}seg(q.ep,q.co,.068);seg(q.co,q.ma,.056);boule(q.co,.038);boule(q.mn,.042)}
  x.restore()}
function statues(){for(const po of POSES){const c=document.createElement('canvas');c.width=c.height=360;const x=c.getContext('2d');let g=x.createRadialGradient(180,150,20,180,190,260);g.addColorStop(0,'#3d5078');g.addColorStop(1,'#141b2e');x.fillStyle=g;x.fillRect(0,0,360,360);
    g=x.createLinearGradient(0,0,0,330);g.addColorStop(0,'rgba(255,240,200,.3)');g.addColorStop(1,'rgba(255,240,200,0)');x.fillStyle=g;x.beginPath();x.moveTo(150,0);x.lineTo(210,0);x.lineTo(330,330);x.lineTo(30,330);x.fill();
    g=x.createLinearGradient(0,318,0,356);g.addColorStop(0,'#f1eee8');g.addColorStop(1,'#8f8a82');x.fillStyle=g;rr(x,96,324,168,36,4);x.fill();g=x.createLinearGradient(0,308,0,328);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#c9c4ba');x.fillStyle=g;rr(x,82,310,196,18,5);x.fill();mannequin(x,180,313,252,po.p,po);po.img=c.toDataURL('image/jpeg',.92)}}
const img=u=>'<img src="'+u+'" alt="">';

/* ---------- gages du cambrioleur maladroit ---------- */
const GAGES_CASSE=[['🚓','Imite la sirène de police en faisant le tour de l’image.'],['📸','Photo d’identité : de face, de profil… puis ta plus belle grimace.'],['🙏','Présente tes excuses au gardien, à genoux et en chantant.'],['🗿','Reste en statue pendant que les autres essaient de te faire rire.'],
 ['🐕','Tu es le chien policier : renifle tout le monde et trouve le coupable.'],['⛓️','Mains dans le dos, comme menotté : trois tours sur toi-même sans tomber.'],['💎','Rends le diamant : offre un caillou imaginaire à chacun, avec une révérence.'],['🕵️','Donne ton alibi en dix secondes. Si personne n’y croit, recommence.'],
 ['🎤','Chante « Je suis innocent » sur l’air de « Frère Jacques ».'],['🐈','Tu es le chat du musée : miaule et frotte-toi contre trois personnes.'],['🧹','Efface tes empreintes : essuie le sol en dansant.'],['🖼️','Deviens un tableau célèbre : les autres doivent deviner lequel.'],
 ['💰','Porte jusqu’à la porte un sac de butin imaginaire beaucoup trop lourd.'],['🤫','Fais rire quelqu’un sans faire le moindre bruit.']];

/* ---------- bruitages ---------- */
const sonPas=()=>{son(95,.07,.09,'sine',0,55);vent(.05,.045,900,0,1)};
const sonHein=()=>{son(330,.12,.16,'triangle',0,440);son(440,.22,.16,'triangle',.14,640)};
const sonPanne=()=>{son(520,.9,.22,'sawtooth',0,45);vent(.5,.2,1800,0,1,'lowpass',200)};
const sonPrise=()=>{[76,79,83,88,91,95].forEach((n,i)=>son(HZ(n),.9,.12,'sine',.3+i*.09));vent(.3,.12,5200,0,2);son(2100,.5,.06,'sine')};
const sonClac=()=>{vent(.06,.6,1400,0,1.2);son(70,.25,.4,'sine',0,40);vent(1.2,.05,7000,.08,3)};
const sonDepart=()=>{son(660,.1,.16,'triangle');son(990,.4,.2,'triangle',.12)};

/* ---------- musique : un jazz de cambrioleurs, contrebasse qui marche et claquements de doigts ---------- */
const BASSE=[[38,41,45,44],[43,46,50,49],[36,40,43,42],[41,45,40,39]];
function air(p,m,a,d,niv){const sw=p%4===2?a+d*.62:a,b=m%4;
  if(niv===3){if(p%4===0)INS.pied(a,.9);if(p%8===4)INS.caisse(a,.4);INS.char(a,p%2?.05:.1,.03);if(p%2===0)INS.basse(a,[38,38,41,38,43,38,44,45][p>>1]+(b===3?1:0),d*1.6,.42);
    if(p===0||p===6||p===12)for(const n of[62,65,69])INS.cuivre(a,n+(b%2?1:0),d*1.6,.045);return}
  if(p%4===0)INS.basse(a,BASSE[b][p>>2],d*3.2,.5);
  if(p===4||p===12){souf(mus,a,.05,.3,2300,2.2);osc(mus,a,1500,.03,.07,'triangle')}
  if(niv>0){if(p%4===0||p%8===6)INS.char(p%4?sw:a,.07,.05);if(niv>1&&p%4===2)INS.char(sw,.04,.03)}
  const V1=[[,,,,,,69,,,,65,,,,,],[,,,,,,67,,,64,,,,,62,],[,,72,,,,69,,,,,,67,,,],[,,,,65,,,64,,,63,,,,,]][b][p];if(V1&&niv>0&&(m>>2)%2===0)INS.cloche(p%4===2?sw:a,V1,.09);
  const C=[[62,,,65,,,,,69,,68,,,,,],[,,67,,,,70,,,,,,,,,],[60,,,64,,,,,67,,66,,,,,],[,,65,,,,64,,63,,,,62,,,]][b][p];if(C&&(niv>1||(m>>2)%2===1&&niv>0))INS.cuivre(p%4===2?sw:a,C,d*1.5,niv>1?.055:.035);
  if(niv>1&&p===0)INS.nappe(a,BASSE[b][0]+24,d*16,.016)}
const ZIK={on:false,p:0,q:0,niv:0,bpm:104,
  tic(){if(!this.on||!sonOn()||!CFG.musique||!P.on)return;const d=15/this.bpm;if(this.q<ac.currentTime-.3)this.q=ac.currentTime+.05;while(this.q<ac.currentTime+.14){air(this.p%16,this.p>>4,this.q,d,this.niv);this.p++;this.q+=d}}};

/* ---------- surveillances : chacune règle un ou plusieurs des quatre faisceaux ---------- */
const Y={t:0,th:0,sens:1,volte:8,inv:8,ph:0,ret:0,n:0,sir:0};
const enJeu=()=>P.on&&(P.ph==='aller'||P.ph==='retour');
function uGarde(dt,o,i,vit=1.15){const G0=GARDE,rx=Math.max(.5,Ld()/2-1.6),rz=Math.max(.8,SALLE.Lc/2-2.4),c=aC(),per=Math.PI*(3*(rx+rz)-Math.sqrt((3*rx+rz)*(rx+3*rz))),av=dt*o.v*vit;
  /* il a entendu quelque chose : demi-tour */
  Y.volte-=dt;if(Y.volte<=0){Y.volte=rnd(11,6.5)/o.v;if(enJeu()){G0.sens*=-1;G0.bulle=1.1;sonHein()}}
  G0.u+=av*G0.sens/per;const a=G0.u*TAU;G0.x=c+Math.cos(a)*rx;G0.z=Math.sin(a)*rz;const cap=Math.atan2(Math.cos(a)*rz*G0.sens,-Math.sin(a)*rx*G0.sens);let d=cap-G0.cap;d=Math.atan2(Math.sin(d),Math.cos(d));G0.cap+=d*Math.min(1,dt*5.5);
  const p0=G0.pas;G0.pas+=av*4.6;if(Math.sin(p0)*Math.sin(G0.pas)<0&&P.on)sonPas();G0.vu=1;
  const l=G0.cap+Math.sin(Y.t*1.25)*.3,fx=Math.cos(G0.cap),fz=Math.sin(G0.cap),px=G0.x+fx*1.12-fz*.42,pz=G0.z+fz*1.12+fx*.42;
  faisceau(i,{x:px,y:1.62,z:pz,tx:px+Math.cos(l)*2.3,tz:pz+Math.sin(l)*2.3,ang:.3,pen:.2,c:0xffe9bd,I:2.7});const pc=G0.pinceau;pc.position.set(px,.05,pz);pc.rotation.y=-l;pc.scale.set(3,1,2.4);pc.material.opacity=.7*LUM.gain}
function uRonds(o,n,i0){const rx=Ld()/2-.2,rz=Math.max(.6,SALLE.Lc/2-1.7),c=aC(),w=1.45/Math.max(rx,rz);
  for(let k=0;k<n;k++){const t=Y.t*w,x=c+rx*Math.sin(t*(1+.13*k)+k*2.4+Y.ph),z=rz*Math.sin(t*(1.31-.17*k)+k*1.3+Y.ph*2);faisceau(i0+k,{x:c+(x-c)*.5,y:15,z:z*.5,tx:x,tz:z,ang:Math.atan(1.75/15),pen:.16,c:0xeef4ff,I:2.1})}}
function uPhare(dt,o,i,coul,w){Y.th+=dt*o.v*w*Y.sens;if(Y.ret&&!P.alarme){Y.inv-=dt;if(Y.inv<=0){Y.inv=rnd(10,6);if(enJeu()){Y.sens*=-1;son(180,.3,.2,'sawtooth',0,90)}}}
  const x=aC(),reach=Math.hypot(Ld()/2+.5,SALLE.Lc/2)+.3;faisceau(i,{x,y:17,z:0,tx:x,tz:0,ang:Math.atan(reach/17),pen:.03,c:coul,I:2.4,gobo:TEX.rayon2,rot:Y.th});
  const e=o.D.anim.oeil;if(e)e.userData.tete.rotation.y=Y.th-T2-RACINE.rotation.y}
function uCams(o,n,i0){const L=o.D.anim.cams||[];L.forEach((c,k)=>{const s=c.userData.cote,sw=Math.sin(Y.t*(.52+.07*k)+k*2.3+Y.ph)*.7,tx=clamp(c.position.x+Math.sin(sw)*4,aE()+1.25,aF()-1.25),tz=c.position.z-s*Math.cos(sw)*4,ld=Math.hypot(tx-c.position.x,tz-c.position.z),dx=(tx-c.position.x)/ld,dz=(tz-c.position.z)/ld,px=c.position.x+dx*.6,pz=c.position.z+dz*.6;
    c.userData.tete.rotation.set(0,Math.atan2(-dz,dx)-c.rotation.y,-.5);c.userData.voyant.visible=k<n&&G.clock*2.2%1<.6;if(k<n)faisceau(i0+k,{x:px,y:1.9,z:pz,tx,tz,ang:.25,pen:.2,c:0xe2f7ff,I:2.5})})}
const SYS={
  ronde(dt,o){uGarde(dt,o,0);Y.n=1},
  plafond(dt,o){Y.n=Y.ret?3:2;uRonds(o,Y.n,0)},
  phare(dt,o){uPhare(dt,o,0,0xffc66a,Y.ret?.8:.55);Y.n=1},
  cameras(dt,o){Y.n=Y.ret?4:3;uCams(o,Y.n,0)},
  tout(dt,o){uGarde(dt,o,0);uRonds(o,1,1);uCams(o,1,2);Y.n=3;if(P.alarme){uPhare(dt,o,3,0xff2a1c,1.15);Y.n=4}}};
function surveille(dt){if(P.on&&['journal','gage','fin'].includes(P.ph)){for(let i=0;i<4;i++)faisceau(i,null);GARDE.g.visible=GARDE.pinceau.visible=false;return}const D=SALLES[P.salle],v=DIFF[CFG.diff].v*(Y.ret?1.2:1),o={v,D};Y.t+=dt*v;GARDE.vu=0;Y.n=0;SYS[D.sys](dt,o);for(let i=Y.n;i<4;i++)faisceau(i,null);GARDE.g.visible=!!GARDE.vu;GARDE.pinceau.visible=!!GARDE.vu&&LUM.gain>.02;if(GARDE.vu)poseGardien(dt,1)}

/* ---------- la partie ---------- */
const P={on:false,pret:false,ph:'demo',t:0,dur:0,k:0,salle:0,plan:[],txt:null,sur:null,noir:0,butin:0,ev:null,alarme:false,etat:''};
const MUSEE={incl:0};
let JOURNAL=null;
const salle=()=>SALLES[P.salle];
function va(ph,dur){P.ph=ph;P.t=0;P.dur=dur}
function pin(){const x=salle().tresor.x;LUM.pin.position.set(x-1.6,6.5,0);LUM.pin.target.position.set(x,.8,0);LUM.lune.shadow.needsUpdate=true}
function montre(i){for(const D of SALLES)if(D.g)D.g.visible=false;const D=SALLES[i];if(!D.g||D.dim!==SALLE.dim)construit(i);D.g.visible=true;P.salle=i;remetTresor(D.tresor);pin();
  Object.assign(Y,{t:0,th:rnd(TAU),sens:1,volte:rnd(9,6),inv:rnd(9,6),ph:rnd(TAU),ret:0});GARDE.u=.5;GARDE.sens=1;GARDE.cap=-T2;GARDE.bulle=0;P.alarme=false;P.ev=null}
function lancePartie(){P.plan=CFG.duree>=5?[0,1,2,3,4]:[0,un([1,2,3]),4];P.k=-1;P.butin=0;P.sacP=melange(POSES.filter(p=>p.n!=='L’Égyptien'));P.noir=1;P.sur=null;LUM.feu=0;LUM.rouge=0;JOURNAL.visible=false;P.dep=clamp(GEOGAME.dep.n,1,P.plan.length)-1;montre(P.plan[P.dep]);P.etat=P.plan.length+' salles';
  dit({long:1,p:'🕶️',c:'#ffcf50',s:'Mission de cette nuit',b:'Le casse du siècle',t:'Dans l’ombre, on avance. Dans la lumière, on fait la statue ! Tu bouges dans la lumière ? Repéré : retourne au mur d’où tu viens.',bas:'Le casse du siècle'});
  ZIK.on=true;ZIK.niv=0;ZIK.p=0;ZIK.bpm=104;va('titre',bref(P.txt.b+' '+P.txt.t)*.75)}
function entre(k){P.k=k;const D=salle(),po=P.pose=D.cle==='egypte'?POSES.find(p=>p.n==='L’Égyptien'):P.sacP.pop(),n=P.plan.length;P.etat='Salle '+(k+1)+'/'+n+' · Butin '+P.butin;
  dit({long:1,pose:1,p:img(po.img),c:D.c,s:'Salle '+(k+1)+' sur '+n+' · '+D.nom+' · à voler : '+D.butin.le,b:'Statue : '+po.n,t:po.x+' Dans l’ombre, avance '+D.allure+'.',bas:D.nom});
  ZIK.on=true;ZIK.niv=0;ZIK.bpm=104;if(k)SON.gong();va('salle',bref(P.txt.b+' '+P.txt.t)*.75)}
/* → : l'étape en cours se termine, ou salle suivante pendant l'action ; ← : salle précédente */
function saute(k){if(!P.on||P.ph==='fondu')return;if(k>0&&!['aller','retour'].includes(P.ph)){P.t=P.dur;return}
  const v=k>0?P.k+1:Math.max(P.dep||0,P.k-1);P.alarme=false;P.ev=null;ZIK.on=false;if(v>=P.plan.length)return final();if(['journal','gage','fin'].includes(P.ph)||P.k<0)return;JOURNAL.visible=false;LUM.feu=0;LUM.rouge=0;montre(P.plan[v]);entre(v)}
function jambe(ret){const D=salle(),po=P.pose,d=DIFF[CFG.diff],al=P.alarme=!!ret&&P.k===P.plan.length-1,dur=d.t-(ret?2:0)-(al?2:0);Y.ret=ret;
  const b=al?'Alarme ! Fuyez vers la porte !':ret?'Rapporte '+D.butin.le+' à la porte !':'Va chercher '+D.butin.le+' !';
  dit({bande:1,p:img(po.img),c:al?'#ff5a48':D.c,s:'Lumière : statue '+po.de+' · Ombre : '+(al?'on file !':D.allure),b,bas:b,k:1});
  ZIK.on=true;ZIK.niv=al?3:ret?2:1;ZIK.bpm=al?138:ret?112:104;P.ev=null;P.bips=-1;if(!al&&(P.k>0||ret)&&Math.random()<(ret?.85:.5))P.ev={t:rnd(dur-9,5),type:un(['eclair','panne'])};
  if(al)G.choc=1;sonDepart();va(ret?'retour':'aller',dur)}
function prise(){const D=salle();ZIK.on=false;sonPrise();P.butin++;P.etat='Salle '+(P.k+1)+'/'+P.plan.length+' · Butin '+P.butin;P.eclats=0;
  dit({bande:1,p:img(D.photo),c:'#ffcf50',s:D.butin.nom[0].toUpperCase()+D.butin.nom.slice(1)+' : dans le sac !',b:'Demi-tour, on rentre !',bas:'Demi-tour, on rentre !'});va('prise',4.6)}
function feu(){const der=P.k===P.plan.length-1;ZIK.on=false;sonClac();P.alarme=false;
  if(der)dit({long:1,p:'🚨',c:'#ff5a48',s:'Les grilles du musée se ferment',b:'Tout le monde est dehors ?',t:'Celui qui est encore dans la salle passe la nuit au musée !',bas:'Tout le monde est dehors ?'});
  else dit({long:1,p:'💡',c:'#ffe2a8',s:'Le gardien allume la salle',b:'Tout le monde est sorti ?',t:'Encore dans la salle ? Pris la main dans le sac ! On s’en souviendra à la fin…',bas:'Tout le monde est sorti ?'});va('feu',bref(P.txt.b+' '+P.txt.t))}
function final(){JOURNAL.visible=true;P.tj=0;P.fete=0;SON.bravo();P.etat='Butin : '+P.butin+' trésors';
  dit({long:1,p:'📰',c:'#ffcf50',s:'Fin de la partie',b:'Le casse du siècle est réussi !',t:CFG.gage?'À trois, montrez du doigt celui qui s’est fait repérer le plus souvent… Un, deux, trois !':'Tout le butin est dans le sac : bravo à toute la bande !',bas:'Bravo !'});va('journal',lecture(P.txt.b+' '+P.txt.t)+1)}
function gage(){const L=P.sacG=P.sacG&&P.sacG.length?P.sacG:melange(GAGES_CASSE),g=L.pop();dit({long:1,gage:1,p:g[0],c:'#ffb12e',s:'Le gage du cambrioleur le plus repéré',b:g[1],t:'',bas:'Le gage !'});SON.gong();va('gage',lecture(g[1])+14)}
function rejoue(){dit({long:1,p:'🔁',c:'#ffcf50',s:'On remet ça',b:'Nouveau casse dans un instant',t:'Tout le monde à la porte, dans la case DÉPART.',bas:'Nouveau casse'});va('fin',bref(P.txt.b+' '+P.txt.t))}

function evenement(dt){const E=P.ev;if(E&&!E.fait&&enJeu()&&P.t>=E.t){E.fait=1;E.t0=G.clock;
    if(E.type==='eclair'){SON.tonnerre();surTexte({p:'⚡',c:'#bcd4ff',s:'Orage sur le musée',b:'Éclair ! Tous statues !'},3.6)}else{sonPanne();surTexte({p:'🔌',c:'#9be89b',s:'Plus une lumière',b:'Panne de courant : foncez !'},4.3)}}
  let e=0,g=1;if(E&&E.fait){const u=G.clock-E.t0;if(E.type==='eclair')e=u<.9?0:u<1?1:u<1.12?.25:u<3?1-.1*Math.sin(u*40):u<3.5?(3.5-u)*2:0;else g=u<.35?(Math.sin(u*60)>0?1:.2):u<4?0:u<4.5?(Math.sin(u*50)>0?1:0):1}
  LUM.eclair+=(e-LUM.eclair)*Math.min(1,dt*30);LUM.gainEv=g}
function deroule(dt){P.t+=dt;const fini=P.t>=P.dur,D=salle(),tr=D.tresor;
  switch(P.ph){
    case'titre':if(fini)entre(P.dep);break;
    case'salle':if(fini){dit({bande:1,p:img(P.pose.img),c:D.c,s:'Tous à la porte, dans la case DÉPART',b:'Prêts ?',bas:'Prêts ?'});P.bips=-1;va('pret',2.7)}break;
    case'pret':{const n=Math.floor(P.t/.8);if(n!==P.bips&&n<3){P.bips=n;son(660,.09,.14,'triangle')}if(fini)jambe(0);break}
    case'aller':case'retour':{const r=Math.ceil(P.dur-P.t);if(r!==P.bips){P.bips=r;if(r<=3&&r>0)son(r===1?880:660,.12,.2,'triangle')}
      if(P.alarme&&(Y.sir-=dt)<=0){Y.sir=.6;Y.sirH=!Y.sirH;son(Y.sirH?740:590,.56,.1,'sawtooth')}
      if(fini){if(P.ph==='aller')prise();else feu()}break}
    case'prise':{animeTresor(tr,clamp((P.t-.5)/3.6),dt);if(P.t>1.2&&!P.eclats){P.eclats=1;const w=new T.Vector3(tr.x,1.6,0).applyMatrix4(RACINE.matrixWorld);
        gerbe({geo:G_ECLAT,mat:mEclat(),n:46,x:w.x,y:1.6,v:[.6,3.2],vy:[2,6.5],t:[.05,.11],g:7,vie:2.2,ombre:false,cols:['#fff2b8','#ffd24a','#ffffff'],init(p){p.z+=w.z}})}if(fini)jambe(1);break}
    case'feu':if(fini){P.change=0;va('fondu',1.9)}break;
    case'fondu':{P.noir=P.t<.7?P.t/.7:P.t<1.15?1:Math.max(0,1-(P.t-1.15)/.7);if(P.t>=.8&&!P.change){P.change=1;P.suite=P.k+1<P.plan.length;if(P.suite){LUM.feu=0;LUM.rouge=0;montre(P.plan[P.k+1])}}
      if(P.t>=1.9){if(P.suite)entre(P.k+1);else final()}break}
    case'journal':{P.tj+=dt;if((P.fete-=dt)<=0&&P.t<P.dur-2){P.fete=.5;const x=rnd(V.WH*.4,-V.WH*.4),z=rnd(3.5,-3.5);gerbe({geo:G_BILLET,mat:mBillet(),n:26,x,y:.4,ray:.3,v:[.5,3],vy:[5,9],t:[.26,.36],g:6,frein:.9,plane:1,vie:4.2,plat:1,cols:['#8fd08a','#b7e3a6','#ffd24a','#7cc47a'],init(p){p.z+=z}});SON.pop(.4)}if(fini){if(CFG.gage)gage();else rejoue()}break}
    case'gage':if(fini)rejoue();break;
    case'fin':if(fini)lancePartie();break}
  /* lumières selon l'étape */
  const actif=['titre','salle','pret','aller','retour'].includes(P.ph),jour=['journal','gage','fin'].includes(P.ph),der=P.k===P.plan.length-1;
  LUM.gainPh+=((actif?1:0)-LUM.gainPh)*Math.min(1,dt*7);const f=P.ph==='feu'?(P.t<.5?(Math.sin(P.t*70)>0?1:.15):1):jour||(P.ph==='fondu'&&(!P.change||!P.suite))?1:0;LUM.feu+=(f-LUM.feu)*Math.min(1,dt*18);
  LUM.rouge=P.alarme&&P.ph==='retour'?.45+.45*Math.sin(G.clock*7):P.ph==='feu'&&der?.3+.3*Math.sin(G.clock*7):0;
  LUM.art=P.ph==='prise'?1+lisse(P.t/.6)*1.2*(1-tr.pris):tr.pris>=1?.12:1;evenement(dt);
  SALLE.dep.material.opacity+=((['titre','salle','pret'].includes(P.ph)?.85:P.ph==='retour'?.5:jour?0:.22)-SALLE.dep.material.opacity)*Math.min(1,dt*4);
  if(JOURNAL.visible){const u=lisse(P.tj/1.25);JOURNAL.scale.setScalar(Math.max(.001,u));JOURNAL.rotation.y=(1-u)*TAU*2.5+.05+(SALLE.h?T2:0)}}

/* éclats et billets */
const G_ECLAT=new T.OctahedronGeometry(1,0),G_BILLET=new T.PlaneGeometry(1.7,.85);let _me,_mb;
const mEclat=()=>_me||(_me=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));
const mBillet=()=>_mb||(_mb=std({color:0xffffff,side:T.DoubleSide,roughness:.7}));

/* le journal du lendemain, qui arrive en tournoyant */
function journal(){const t=peinte(1024,1360,(c,w,h)=>{c.fillStyle='#efe6d2';c.fillRect(0,0,w,h);const r=graine(3);c.fillStyle='rgba(120,100,60,.06)';for(let i=0;i<900;i++)c.fillRect(r()*w,r()*h,r()*26,1.5);
    const N='#1c1814';c.fillStyle=N;c.textAlign='center';c.textBaseline='middle';c.font='900 96px Georgia,"Times New Roman",serif';c.fillText('LE PETIT MATIN',w/2,92);c.fillRect(48,150,w-96,7);c.fillRect(48,163,w-96,2);
    c.font='700 28px Georgia,serif';c.fillText('ÉDITION SPÉCIALE  ·  DERNIÈRE MINUTE  ·  5 CENTIMES',w/2,192);c.fillRect(48,216,w-96,2);
    c.font='400 178px "Lilita One",Impact,"Arial Black",sans-serif';c.fillText('LE CASSE',w/2,330);c.fillText('DU SIÈCLE !',w/2,500);
    c.font='italic 700 43px Georgia,serif';c.fillText('Le diamant Étoile de minuit a disparu cette nuit',w/2,620);c.fillRect(48,660,w-96,3);
    /* la photo : le socle vide */
    const px=60,py=690,pw=560,ph=430;let g=c.createLinearGradient(0,py,0,py+ph);g.addColorStop(0,'#3a3f4c');g.addColorStop(1,'#14161c');c.fillStyle=g;c.fillRect(px,py,pw,ph);g=c.createRadialGradient(px+pw/2,py+ph*.52,10,px+pw/2,py+ph*.52,pw*.5);g.addColorStop(0,'rgba(255,245,210,.6)');g.addColorStop(1,'rgba(255,245,210,0)');c.fillStyle=g;c.fillRect(px,py,pw,ph);
    c.fillStyle='#b9b2a4';c.fillRect(px+pw/2-90,py+ph*.56,180,ph*.44);c.fillStyle='#d8d2c6';c.fillRect(px+pw/2-108,py+ph*.52,216,26);c.strokeStyle='#f5f1e6';c.lineWidth=7;c.setLineDash([16,12]);c.beginPath();c.moveTo(px+pw/2,py+ph*.2);c.lineTo(px+pw/2+62,py+ph*.33);c.lineTo(px+pw/2,py+ph*.5);c.lineTo(px+pw/2-62,py+ph*.33);c.closePath();c.stroke();c.setLineDash([]);
    c.fillStyle='#f5f1e6';c.font='900 76px Georgia,serif';c.fillText('?',px+pw/2,py+ph*.345);c.fillStyle=N;c.font='italic 400 27px Georgia,serif';c.textAlign='left';c.fillText('Le socle, ce matin. Il ne reste qu’un courant d’air.',px,py+ph+30);
    /* colonne de droite */
    c.font='900 48px Georgia,serif';['« Je n’ai vu','que des','statues »'].forEach((l,i)=>c.fillText(l,660,725+i*58));c.font='italic 400 30px Georgia,serif';c.fillText('— le gardien de nuit',660,912);
    c.fillStyle='rgba(28,24,20,.5)';for(let i=0;i<7;i++)c.fillRect(660,960+i*25,i===6?190:304,8);
    c.fillStyle=N;c.fillRect(48,1178,w-96,3);c.fillStyle='rgba(28,24,20,.5)';for(let k=0;k<3;k++)for(let i=0;i<5;i++)c.fillRect(60+k*312,1206+i*25,k===2&&i>1?0:i===4?170:280,8);
    c.strokeStyle=N;c.lineWidth=3;c.strokeRect(684,1234,292,96);c.fillStyle=N;c.font='900 27px Georgia,serif';c.fillText('PERDU : portrait',700,1266);c.font='400 25px Georgia,serif';c.fillText('d’une dame canard.',700,1300)});
  const g=new T.Group,pl=new T.PlaneGeometry(1,1360/1024).rotateX(-T2).rotateY(-T2),p=new T.Mesh(pl,new T.MeshBasicMaterial({map:t,color:0xdcdcdc,toneMapped:false,depthTest:false})),o=new T.Mesh(pl,new T.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));p.position.y=.2;o.position.set(.12,.1,.12);o.scale.setScalar(1.02);p.renderOrder=5;o.renderOrder=4;g.add(o,p);g.visible=false;RACINE.add(g);JOURNAL=g;JOURNAL.pl=p}
function poseJournal(){if(!JOURNAL)return;const h=Math.min(Ld()+.9,SALLE.Lc*1.25,SALLE.h?6.1:5);JOURNAL.children.forEach(m=>m.scale.setScalar(h/(1360/1024)*(m===JOURNAL.pl?1:1.02)));JOURNAL.position.set(SALLE.h?aC():-1.35,0,SALLE.h?1:0)}

/* ---------- textes ---------- */
const fine=t=>String(t||'').replace(/ ([!?:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
function dit(o){for(const k of['b','t','s','bas'])o[k]=fine(o[k]);P.txt=o;P.sur=null}
function surTexte(o,dur){const q={...P.txt,...o};for(const k of['b','s'])q[k]=fine(q[k]);q.bas=q.b;P.sur={o:q,fin:P.t+dur,ph:P.ph}}
function texte(){const h=$('haut'),b=$('bas');let o=P.on&&P.txt;if(o&&P.sur){if(P.ph===P.sur.ph&&P.t<P.sur.fin)o=P.sur.o;else P.sur=null}
  $('noir').style.opacity=P.noir>.004?P.noir:0;if(!o){h.classList.remove('vu');b.classList.remove('vu');P.vu=null;return}
  if(o!==P.vu){P.vu=o;h.className='panneau'+(o.long?' long':'')+(o.bande?' bande':'')+(o.pose?' pose':'')+(o.gage||o.b.length>34?' gage':'')+(o.b.length>62?' fourni':'');for(const e of[h,b]){e.style.setProperty('--c',o.c);e.querySelector('.picto').innerHTML=o.p}
    h.querySelector('small').textContent=o.s||'';h.querySelector('b').textContent=o.b;h.querySelector('span').textContent=o.t||'';b.querySelector('b').textContent=o.bas;h.querySelector('.sec').textContent=''}
  h.classList.add('vu');b.classList.toggle('vu',!!CFG.deux);if(o.k){const s=String(Math.max(0,Math.ceil(P.dur-P.t))),e=h.querySelector('.sec');if(e.textContent!==s)e.textContent=s;e.classList.toggle('fin',P.dur-P.t<5)}
  if($('etat').textContent!==P.etat)$('etat').textContent=P.etat}

/* ---------- boucle ---------- */
function pas(dt){G.clock+=dt;if(P.on)deroule(dt);else{LUM.gainPh=1;LUM.gainEv=1;LUM.art=1;LUM.eclair=0}
  if(P.ph!=='fondu'&&P.noir>0)P.noir=Math.max(0,P.noir-dt*1.5);LUM.gain=LUM.gainPh*(LUM.gainEv==null?1:LUM.gainEv);surveille(dt);
  const tr=salle().tresor;if(tr.t.userData.tourne){tr.t.userData.tourne.rotation.y+=dt*.7;tr.t.userData.etoiles.forEach((e,i)=>e.scale.setScalar(Math.max(.02,.34+.3*Math.sin(G.clock*(3+i*.7)+i*2))))}
  ambiance();for(const g of G.gerbes)majGerbe(g,dt);G.gerbes=G.gerbes.filter(g=>!g.fini);G.choc*=Math.exp(-dt*5);CAM.position.copy(V.cam);if(G.choc>.01){CAM.position.x+=Math.sin(G.clock*71)*G.choc*.12;CAM.position.z+=Math.sin(G.clock*57+1)*G.choc*.12}ZIK.tic()}
let vuMs=0,l0=0,nb0=0;
function boucle(ms){requestAnimationFrame(boucle);const t=ms/1000,dr=clamp(t-vuMs,0,.25);vuMs=t;if(!P.pret||window.__banc)return;l0+=dr;if(++nb0>=90){if(l0/nb0>.024&&ppx>.55){ppx*=.85;cadreM();V.zP=0}l0=nb0=0}
  /* onglet ralenti : on rattrape le temps par petits pas, pour que le jeu reste à l'heure */
  for(let r=dr;r>0;r-=.05)pas(Math.min(.05,r));texte();R.render(sc,CAM)}

/* ---------- fiche et réglages ---------- */
function taille(){const av=SALLE.dim;mesure();V.zP=0;if(SALLE.dim===av&&SALLE.zm)return;zones();poseJournal();if(P.pret){const D=salle(),pris=D.tresor.pris;construit(P.salle);D.g.visible=true;pin();if(pris>=1)animeTresor(D.tresor,1,0)}}
function repos(){P.on=false;P.ph='demo';P.txt=null;P.noir=0;P.alarme=false;LUM.feu=0;LUM.rouge=0;JOURNAL.visible=false;G.ph='demo';montre(0);SALLE.dep.material.opacity=.85}
function majFiche(){$('fRegl').innerHTML=REGL.map(([k,t,C])=>'<div class="ligne"><span>'+t+'</span><div class="choix" data-k="'+k+'">'+C.map((c,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(CFG[k]===c[0])+'">'+c[1]+'</button>').join('')+'</div></div>').join('');
  GEOGAME.depart(Array.from({length:CFG.duree>=5?5:3},(_,i,)=>CFG.duree>=5?SALLES[i].nom:['Première salle','Salle surprise','Dernière salle'][i]),$('fRegl'));REG.lect=CFG.lect;REG.bruit=CFG.bruit;const h=CFG.sens==='h'||(CFG.sens==='auto'&&CFG.forme!=='c'&&innerWidth/innerHeight>1.25);$('cote').textContent=h?'à gauche de l’image, et le trésor est à droite':'en bas de l’image, et le trésor est en haut'}
function lance(){if(!P.pret)return;audio();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}G.ph='jeu';document.body.className='jeu';P.on=true;LUM.gainPh=0;lancePartie();calme()}
function arret(){if(!P.on)return;if(ac)mus.gain.setTargetAtTime(.42,ac.currentTime,.02);document.body.className='fiche';document.body.classList.remove("calme");repos();texte();majFiche()}
async function demarreCasse(){majFiche();
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;CFG[k]=REGL.find(l=>l[0]===k)[2][+b.dataset.i][0];localStorage.setItem('casse_reg',JSON.stringify(CFG));majFiche();$('fRegl').querySelector('[data-k='+k+'] [data-i="'+b.dataset.i+'"]').focus();if(P.pret&&(k==='sens'||k==='forme'))taille()};
  $('go').onclick=lance;$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});GEOGAME.commandes({actif:()=>P.on,suite:()=>saute(1),retour:()=>saute(-1),nom:()=>['aller','retour'].includes(P.ph)?'Salle suivante':'Passer',nomRetour:()=>'Salle précédente'});addEventListener('mousemove',calme);addEventListener('resize',()=>{if(P.pret){taille();majFiche()}});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});
  const go=$('go');go.disabled=true;go.textContent='Préparation du musée…';
  try{if(!rendu())throw new Error('WebGL');G.gerbes=[];J=MUSEE;sc=MUSEE.scene=new T.Scene();sc.background=new T.Color(0x05060a);sc.add(RACINE);try{await document.fonts.load('400 96px "Lilita One"')}catch(e){}
    gobos();matieresMusee();lumieres();gardien();journal();mesure();V.zP=0;zones();poseJournal();LUM.gainPh=1;LUM.gainEv=1;
    for(let i=0;i<SALLES.length;i++){go.textContent='Préparation du musée… salle '+(i+1)+' sur '+SALLES.length;await new Promise(r=>setTimeout(r,30));construit(i);
      /* une image de chaque salle dès maintenant : pas d'à-coup pendant la partie */
      for(const D of SALLES)if(D.g)D.g.visible=D===SALLES[i];P.salle=i;pin();LUM.gain=1;surveille(.01);ambiance();R.render(sc,CAM)}
    for(const D of SALLES)D.photo=photo(D.butin.cle);statues();cadreM();V.zP=0;P.pret=true;repos();go.disabled=false;go.textContent='Plein écran et son'}catch(e){console.error(e);$('panne').hidden=false;go.textContent='3D indisponible'}
  requestAnimationFrame(boucle)}
demarreCasse();
